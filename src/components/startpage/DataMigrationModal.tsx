"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface DataMigrationModalProps {
  open: boolean;
  onClose: () => void;
  onExportJson: () => Promise<string> | string;
  onImportJson: (
    rawJson: unknown
  ) => Promise<{ importedItems: number; importedCategories: number }>;
  onResetLocal: () => Promise<void>;
}

/**
 * 数据备份、导入与本地数据重置弹窗组件（支持 Schema v0 -> v1 自动迁移）。
 */
export function DataMigrationModal({
  open,
  onClose,
  onExportJson,
  onImportJson,
  onResetLocal,
}: DataMigrationModalProps) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  /**
   * 触发生成并下载包含全量书签、分类及个人偏好的 JSON 备份文件。
   */
  const handleExport = async () => {
    const json = await onExportJson();
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement("a");
    link.href = url;
    link.download = `puddingnav-backup-${dateStamp}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  /**
   * 读取用户选择的 JSON 文件并执行版本迁移与数据导入合并，返回导入结果提示。
   */
  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFeedback(null);

    try {
      const content = await file.text();
      const parsed = JSON.parse(content) as unknown;
      const stats = await onImportJson(parsed);
      setFeedback({
        type: "success",
        text: t.migrationModal.importSuccess
          .replace("{items}", String(stats.importedItems))
          .replace("{categories}", String(stats.importedCategories)),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setFeedback({
        type: "error",
        text: t.migrationModal.importFailed.replace("{error}", message),
      });
    } finally {
      event.target.value = "";
    }
  };

  /**
   * 确认重置后清除本机覆盖层并刷新提示信息。
   */
  const handleReset = async () => {
    await onResetLocal();
    setFeedback({
      type: "success",
      text: t.migrationModal.resetSuccess,
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent className="max-w-lg" closeLabel={t.actions.close}>
        <DialogHeader>
          <DialogTitle>{t.migrationModal.title}</DialogTitle>
          <DialogDescription>{t.migrationModal.subtitle}</DialogDescription>
        </DialogHeader>

        <div className="mt-5 space-y-3">
          {/* 导出 */}
          <div className="flex flex-col justify-between gap-3 rounded-xl bg-surface-muted p-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {t.migrationModal.exportTitle}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.migrationModal.exportDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover"
            >
              <Download className="h-4 w-4" />
              <span>{t.migrationModal.exportButton}</span>
            </button>
          </div>

          {/* 导入 */}
          <div className="flex flex-col justify-between gap-3 rounded-xl bg-surface-muted p-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {t.migrationModal.importTitle}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.migrationModal.importDesc}
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-surface px-3.5 py-2 text-xs font-semibold text-foreground shadow-xs transition hover:bg-surface-hover"
            >
              <Upload className="h-4 w-4" />
              <span>{t.migrationModal.importButton}</span>
            </button>
          </div>

          {/* 重置（Radix AlertDialog 二次确认） */}
          <div className="flex flex-col justify-between gap-3 rounded-xl bg-red-500/8 p-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">
                {t.migrationModal.resetTitle}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.migrationModal.resetDesc}
              </p>
            </div>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button
                  type="button"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-red-500/12 px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-500/20 dark:text-red-400"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{t.migrationModal.resetButton}</span>
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {t.migrationModal.resetTitle}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {t.migrationModal.resetConfirm}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t.actions.cancel}</AlertDialogCancel>
                  <AlertDialogAction onClick={handleReset}>
                    {t.actions.confirm}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === "success"
                ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                : "bg-red-500/12 text-red-600 dark:text-red-400"
            }`}
          >
            {feedback.text}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
