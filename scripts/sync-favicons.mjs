import {
  access,
  mkdir,
  readdir,
  readFile,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const SEED_PATH = path.join(ROOT_DIR, "src", "data", "nav-seed.json");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const FAVICONS_DIR = path.join(PUBLIC_DIR, "favicons");

const CONCURRENCY = 5;
const REQUEST_TIMEOUT_MS = 10000;
const MIN_BYTES = 64;
const MAX_BYTES = 256 * 1024;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const KNOWN_EXTS = new Set([".png", ".svg", ".ico", ".webp", ".jpg", ".gif"]);

/**
 * 检查目标图标文件是否已存在于本地磁盘。
 */
async function fileExists(targetPath) {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

/**
 * 校验响应体是否为真实图片，并返回规范扩展名。
 */
function detectImageExtension(buffer, contentType) {
  if (!buffer || buffer.length < MIN_BYTES || buffer.length > MAX_BYTES) {
    return null;
  }

  const ct = (contentType || "").toLowerCase();
  if (ct.includes("text/html") || ct.includes("application/json")) {
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 24 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return ".png";
  }

  // JPEG: FF D8 FF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return ".jpg";
  }

  // GIF: GIF87a / GIF89a
  const ascii6 = buffer.subarray(0, 6).toString("ascii");
  if (ascii6 === "GIF87a" || ascii6 === "GIF89a") {
    return ".gif";
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return ".webp";
  }

  // ICO / CUR: 00 00 01 00 or 00 00 02 00
  if (
    buffer.length >= 6 &&
    buffer[0] === 0x00 &&
    buffer[1] === 0x00 &&
    (buffer[2] === 0x01 || buffer[2] === 0x02) &&
    buffer[3] === 0x00
  ) {
    return ".ico";
  }

  // SVG: 检查前 512 字节是否为合法 SVG 文本且非 HTML
  const headText = buffer
    .subarray(0, 512)
    .toString("utf8")
    .trimStart()
    .toLowerCase();
  if (headText.startsWith("<!doctype html") || headText.startsWith("<html")) {
    return null;
  }
  if (
    (headText.startsWith("<svg") || headText.startsWith("<?xml")) &&
    headText.includes("<svg")
  ) {
    return ".svg";
  }

  // 根据 Content-Type 兜底校验
  if (ct.includes("image/png")) return ".png";
  if (ct.includes("image/svg+xml")) return ".svg";
  if (ct.includes("image/webp")) return ".webp";
  if (ct.includes("image/jpeg") || ct.includes("image/jpg")) return ".jpg";
  if (ct.includes("image/gif")) return ".gif";
  if (ct.includes("image/x-icon") || ct.includes("image/vnd.microsoft.icon")) {
    return ".ico";
  }

  return null;
}

/**
 * 解析图片像素分辨率，用于优先挑选清晰且尺寸合适的图标（如 64px–256px 或 SVG）。
 */
function getImageDimension(buffer, ext) {
  if (ext === ".svg") {
    return { width: 512, height: 512, isVector: true };
  }

  if (ext === ".png" && buffer.length >= 24) {
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    return { width, height, isVector: false };
  }

  if (ext === ".gif" && buffer.length >= 10) {
    const width = buffer.readUInt16LE(6);
    const height = buffer.readUInt16LE(8);
    return { width, height, isVector: false };
  }

  if (ext === ".ico" && buffer.length >= 6) {
    const count = buffer.readUInt16LE(4);
    let maxW = 0;
    let maxH = 0;
    for (let i = 0; i < Math.min(count, 16); i += 1) {
      const offset = 6 + i * 16;
      if (offset + 2 > buffer.length) break;
      const w = buffer[offset] === 0 ? 256 : buffer[offset];
      const h = buffer[offset + 1] === 0 ? 256 : buffer[offset + 1];
      if (w > maxW) maxW = w;
      if (h > maxH) maxH = h;
    }
    return { width: maxW || 32, height: maxH || 32, isVector: false };
  }

  if (ext === ".webp" && buffer.length >= 30) {
    const chunk = buffer.subarray(12, 16).toString("ascii");
    if (chunk === "VP8X") {
      const width = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
      const height = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
      return { width, height, isVector: false };
    }
  }

  return { width: 48, height: 48, isVector: false };
}

/**
 * 为下载到的候选图标计算清晰度评分，优先 SVG 矢量图与 64px–256px 清晰图标。
 */
function scoreCandidate(buffer, ext) {
  const { width, height, isVector } = getImageDimension(buffer, ext);
  const maxSide = Math.max(width, height);
  if (isVector) return 1000;
  // 优先选择 64px~256px 的清晰图标；避免 16px~32px 模糊缩略图与超大原图
  if (maxSide >= 96 && maxSide <= 256) return 900 + (ext === ".png" ? 20 : 0);
  if (maxSide >= 64 && maxSide < 96) return 800 + (ext === ".png" ? 20 : 0);
  if (maxSide > 256 && maxSide <= 512) return 750;
  if (maxSide >= 48) return 600;
  if (maxSide >= 32) return 350;
  return 100;
}

/**
 * 发起带超时的图标下载请求，并校验魔数签名及尺寸评分。
 */
async function fetchCandidate(candidateUrl) {
  const response = await fetch(candidateUrl, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    redirect: "follow",
    headers: {
      "User-Agent": USER_AGENT,
      Accept:
        "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const ext = detectImageExtension(
    buffer,
    response.headers.get("content-type")
  );
  if (!ext) {
    throw new Error("Invalid or unsupported image payload");
  }

  const dim = getImageDimension(buffer, ext);
  return {
    buffer,
    ext,
    score: scoreCandidate(buffer, ext),
    label: dim.isVector ? "svg" : `${dim.width}x${dim.height}`,
  };
}

/**
 * 从 HTML `<link>` 标签字符串中提取指定属性的值。
 */
function extractAttr(tag, attrName) {
  const re = new RegExp(`${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i");
  const match = tag.match(re);
  return match ? (match[1] ?? match[2] ?? match[3] ?? "") : "";
}

/**
 * 抓取目标网页头部 `<link rel="icon">` / `apple-touch-icon` 链接并按分辨率优先级排序返回。
 */
async function discoverHtmlIcons(targetUrl) {
  try {
    const response = await fetch(targetUrl, {
      signal: AbortSignal.timeout(6000),
      redirect: "follow",
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
      },
    });
    if (!response.ok) return [];
    const ct = (response.headers.get("content-type") || "").toLowerCase();
    if (!ct.includes("html")) return [];

    const html = (await response.text()).slice(0, 120_000);
    const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];
    const found = [];

    for (const tag of linkTags) {
      const rel = extractAttr(tag, "rel").toLowerCase();
      if (
        !rel.includes("icon") &&
        !rel.includes("apple-touch-icon")
      ) {
        continue;
      }
      const href = extractAttr(tag, "href").trim();
      if (!href || href.startsWith("data:")) continue;
      try {
        const resolved = new URL(href, response.url || targetUrl).href;
        const isApple = rel.includes("apple-touch-icon");
        const isSvg = resolved.toLowerCase().includes(".svg");
        const sizes = extractAttr(tag, "sizes");
        const maxSize = sizes
          .split(/\s+/)
          .map((s) => Number.parseInt(s.split("x")[0] || "0", 10))
          .reduce((a, b) => Math.max(a, Number.isFinite(b) ? b : 0), 0);
        const priority = isSvg ? 300 : isApple ? 250 : maxSize || 100;
        found.push({ url: resolved, priority });
      } catch {
        // ignore invalid href
      }
    }

    found.sort((a, b) => b.priority - a.priority);
    return found.map((entry) => entry.url).slice(0, 4);
  } catch {
    return [];
  }
}

/**
 * 当同一书签更新了不同扩展名的图标时，清理旧扩展名遗留文件。
 */
async function cleanupOldIcons(itemId, keepFileName) {
  const entries = await readdir(FAVICONS_DIR);
  for (const name of entries) {
    const ext = path.extname(name).toLowerCase();
    if (
      name.startsWith(`${itemId}.`) &&
      KNOWN_EXTS.has(ext) &&
      name !== keepFileName
    ) {
      await unlink(path.join(FAVICONS_DIR, name));
    }
  }
}

/**
 * 删除 `public/favicons/` 目录中已不再被 `nav-seed.json` 引用的孤儿图标文件。
 */
async function cleanupOrphanIcons(activeIconPaths) {
  const entries = await readdir(FAVICONS_DIR);
  let removed = 0;
  for (const name of entries) {
    const ext = path.extname(name).toLowerCase();
    if (!KNOWN_EXTS.has(ext)) continue;
    const relPath = `/favicons/${name}`;
    if (!activeIconPaths.has(relPath)) {
      await unlink(path.join(FAVICONS_DIR, name));
      removed += 1;
    }
  }
  return removed;
}

/**
 * 同步单个公开书签的本地图标：按 HTML 声明、常用高分路径及第三方 Favicon 聚合服务依次择优下载。
 */
async function syncItem(item, force) {
  if (
    !force &&
    typeof item.iconUrl === "string" &&
    item.iconUrl.startsWith("/favicons/")
  ) {
    const existingPath = path.join(PUBLIC_DIR, item.iconUrl.replace(/^\//, ""));
    if (await fileExists(existingPath)) {
      return { status: "skipped", id: item.id };
    }
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(item.url);
  } catch {
    return { status: "failed", id: item.id, reason: `Invalid URL: ${item.url}` };
  }

  const encodedHost = encodeURIComponent(parsedUrl.hostname);
  const htmlCandidates = await discoverHtmlIcons(parsedUrl.href);
  const candidates = Array.from(
    new Set([
      ...htmlCandidates,
      `${parsedUrl.origin}/favicon.svg`,
      `${parsedUrl.origin}/apple-touch-icon.png`,
      `https://www.google.com/s2/favicons?domain=${encodedHost}&sz=128`,
      `https://favicon.im/${encodedHost}?larger=true`,
      `https://icons.duckduckgo.com/ip3/${encodedHost}.ico`,
      `${parsedUrl.origin}/favicon.ico`,
    ])
  );

  let best = null;
  const errors = [];

  for (const candidateUrl of candidates) {
    try {
      const fetched = await fetchCandidate(candidateUrl);
      if (!best || fetched.score > best.score) {
        best = fetched;
      }
      // 如果已经拿到 SVG 或 >= 96px 的清晰图，不必继续额外请求
      if (best.score >= 900) {
        break;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`${candidateUrl} (${message})`);
    }
  }

  if (best) {
    const fileName = `${item.id}${best.ext}`;
    await cleanupOldIcons(item.id, fileName);
    await writeFile(path.join(FAVICONS_DIR, fileName), best.buffer);
    item.iconUrl = `/favicons/${fileName}`;
    return {
      status: "downloaded",
      id: item.id,
      iconUrl: item.iconUrl,
      dim: best.label,
    };
  }

  return { status: "failed", id: item.id, reason: errors.join("; ") };
}

/**
 * 脚本入口：并发拉取缺失或需更新的图标、清理孤儿文件并写回最新 `nav-seed.json`。
 */
async function main() {
  const force = process.argv.includes("--force");
  const rawSeed = await readFile(SEED_PATH, "utf8");
  const seed = JSON.parse(rawSeed);
  const items = Array.isArray(seed.items) ? seed.items : [];
  const publicItems = items.filter((item) => item.visibility !== "private");

  await mkdir(FAVICONS_DIR, { recursive: true });

  let cursor = 0;
  let downloaded = 0;
  let skipped = 0;
  const failed = [];

  /**
   * 并发消费待同步书签队列的工作协程。
   */
  async function worker() {
    while (cursor < publicItems.length) {
      const currentIndex = cursor;
      cursor += 1;
      const item = publicItems[currentIndex];
      const result = await syncItem(item, force);

      if (result.status === "downloaded") {
        downloaded += 1;
        console.log(`[ok] ${result.id} -> ${result.iconUrl} (${result.dim})`);
      } else if (result.status === "skipped") {
        skipped += 1;
      } else {
        failed.push({ id: result.id, reason: result.reason });
        console.warn(`[fail] ${result.id}: ${result.reason}`);
      }
    }
  }

  const workerCount = Math.min(CONCURRENCY, Math.max(1, publicItems.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  const activeIconPaths = new Set(
    items
      .map((item) => item.iconUrl)
      .filter((u) => typeof u === "string" && u.startsWith("/favicons/"))
  );
  const removed = await cleanupOrphanIcons(activeIconPaths);

  await writeFile(SEED_PATH, `${JSON.stringify(seed, null, 2)}\n`, "utf8");

  console.log("");
  console.log(
    `Favicon sync finished: downloaded=${downloaded}, skipped=${skipped}, removedOrphans=${removed}, failed=${failed.length}`
  );
  if (failed.length > 0) {
    console.log("Failed items:");
    for (const entry of failed) {
      console.log(`  - ${entry.id}: ${entry.reason}`);
    }
  }
}

main().catch((err) => {
  console.error("Favicon sync crashed:", err);
  process.exitCode = 1;
});
