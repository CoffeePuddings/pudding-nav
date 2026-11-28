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
const REQUEST_TIMEOUT_MS = 8000;
const MIN_BYTES = 64;
const MAX_BYTES = 256 * 1024;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const KNOWN_EXTS = new Set([".png", ".svg", ".ico", ".webp", ".jpg", ".gif"]);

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
    buffer.length >= 8 &&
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
    buffer.length >= 4 &&
    buffer[0] === 0x00 &&
    buffer[1] === 0x00 &&
    (buffer[2] === 0x01 || buffer[2] === 0x02) &&
    buffer[3] === 0x00
  ) {
    return ".ico";
  }

  // SVG: 检查前 512 字节是否为合法 SVG 文本且非 HTML
  const headText = buffer.subarray(0, 512).toString("utf8").trimStart().toLowerCase();
  if (headText.startsWith("<!doctype html") || headText.startsWith("<html")) {
    return null;
  }
  if (
    (headText.startsWith("<svg") || headText.startsWith("<?xml")) &&
    headText.includes("<svg")
  ) {
    return ".svg";
  }

  // 根据 Content-Type 兜底校验（排除未知二进制与文本）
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

async function fetchCandidate(candidateUrl) {
  const response = await fetch(candidateUrl, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    redirect: "follow",
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const ext = detectImageExtension(buffer, response.headers.get("content-type"));
  if (!ext) {
    throw new Error("Invalid or unsupported image payload");
  }

  return { buffer, ext };
}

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

async function syncItem(item, force) {
  if (!force && typeof item.iconUrl === "string" && item.iconUrl.startsWith("/favicons/")) {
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
  const candidates = [
    `https://favicon.im/${encodedHost}?larger=true`,
    `https://www.google.com/s2/favicons?domain=${encodedHost}&sz=64`,
    `${parsedUrl.origin}/favicon.ico`,
  ];

  const errors = [];
  for (const candidateUrl of candidates) {
    try {
      const { buffer, ext } = await fetchCandidate(candidateUrl);
      const fileName = `${item.id}${ext}`;
      await cleanupOldIcons(item.id, fileName);
      await writeFile(path.join(FAVICONS_DIR, fileName), buffer);
      item.iconUrl = `/favicons/${fileName}`;
      return { status: "downloaded", id: item.id, iconUrl: item.iconUrl };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`${candidateUrl} (${message})`);
    }
  }

  return { status: "failed", id: item.id, reason: errors.join("; ") };
}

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

  async function worker() {
    while (cursor < publicItems.length) {
      const currentIndex = cursor;
      cursor += 1;
      const item = publicItems[currentIndex];
      const result = await syncItem(item, force);

      if (result.status === "downloaded") {
        downloaded += 1;
        console.log(`[ok] ${result.id} -> ${result.iconUrl}`);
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

  await writeFile(SEED_PATH, `${JSON.stringify(seed, null, 2)}\n`, "utf8");

  console.log("");
  console.log(
    `Favicon sync finished: downloaded=${downloaded}, skipped=${skipped}, failed=${failed.length}`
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
