import {
  DEFAULT_PREFERENCES,
  NavDatasetSchema,
  SCHEMA_VERSION,
  type NavDataset,
} from "./schema";

type MigrationStep = (data: Record<string, unknown>) => Record<string, unknown>;

/**
 * 版本迁移注册表：key 表示"从哪个旧版本升级到 key + 1"。
 * 例如未来升级到 schemaVersion = 2 时，只需新增 `1: (v1) => ({ ...v1, schemaVersion: 2, ... })`。
 */
const MIGRATIONS: Record<number, MigrationStep> = {
  // 兼容没有 schemaVersion 的 v0 简单书签格式
  0: (raw) => {
    const now = new Date().toISOString();
    return {
      schemaVersion: 1,
      app: "PuddingNav",
      exportedAt: typeof raw.exportedAt === "string" ? raw.exportedAt : now,
      categories: Array.isArray(raw.categories) ? raw.categories : [],
      items: Array.isArray(raw.items) ? raw.items : [],
      preferences:
        raw.preferences && typeof raw.preferences === "object"
          ? raw.preferences
          : DEFAULT_PREFERENCES,
    };
  },
};

export interface MigrationResult {
  ok: true;
  dataset: NavDataset;
  migratedFrom: number;
}

export interface MigrationError {
  ok: false;
  error: string;
}

/**
 * 将任意 JSON 对象自动升级并校验为当前最新版本的 NavDataset。
 */
export function migrateAndValidateDataset(
  input: unknown
): MigrationResult | MigrationError {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "Invalid JSON root: expected an object." };
  }

  let current: Record<string, unknown> = {
    ...(input as Record<string, unknown>),
  };

  const initialVersion =
    typeof current.schemaVersion === "number" ? current.schemaVersion : 0;

  if (initialVersion > SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported schemaVersion ${initialVersion} (current app supports up to v${SCHEMA_VERSION}).`,
    };
  }

  let version = initialVersion;
  while (version < SCHEMA_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) {
      return {
        ok: false,
        error: `Missing migration step from v${version} to v${version + 1}.`,
      };
    }
    current = step(current);
    version += 1;
  }

  const parsed = NavDatasetSchema.safeParse(current);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const path = firstIssue?.path.join(".") || "root";
    return {
      ok: false,
      error: `Schema validation failed at "${path}": ${firstIssue?.message ?? "Unknown error"}`,
    };
  }

  return {
    ok: true,
    dataset: parsed.data,
    migratedFrom: initialVersion,
  };
}

/**
 * 生成规范化的导出 JSON 文本，既可用于跨浏览器备份，也可直接作为未来数据库版本的 seed 导入源文件。
 */
export function serializeDataset(dataset: NavDataset): string {
  const payload: NavDataset = {
    ...dataset,
    schemaVersion: SCHEMA_VERSION,
    app: "PuddingNav",
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(payload, null, 2);
}
