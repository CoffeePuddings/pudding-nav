"use client";

import { useMemo, useState, type FormEvent } from "react";
import { FolderPlus, Trash2 } from "lucide-react";
import type { CreateNavCategoryInput, NavCategory } from "@/lib/data/schema";
import { buildCategoryTree } from "@/lib/data/category-tree";
import { useI18n } from "@/lib/i18n/context";
import {
  CATEGORY_ICON_OPTIONS,
  CategoryIcon,
  type CategoryIconName,
} from "@/lib/icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ManageCategoriesModalProps {
  open: boolean;
  categories: NavCategory[];
  itemCountsByCategory: Record<string, number>;
  onClose: () => void;
  onAddCategory: (input: CreateNavCategoryInput) => Promise<NavCategory>;
  onDeleteCategory: (id: string) => Promise<void>;
}

const INPUT_CLASS =
  "w-full rounded-xl bg-surface-muted px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-accent/35 dark:placeholder:text-slate-500";

export function ManageCategoriesModal({
  open,
  categories,
  itemCountsByCategory,
  onClose,
  onAddCategory,
  onDeleteCategory,
}: ManageCategoriesModalProps) {
  const { t, localize } = useI18n();

  const categoryTree = useMemo(
    () => buildCategoryTree(categories),
    [categories]
  );

  const [parentId, setParentId] = useState("__root__");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState<CategoryIconName>("folder");
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pendingDeleteCategory, setPendingDeleteCategory] =
    useState<NavCategory | null>(null);

  const activeParentId =
    parentId !== "__root__" &&
    categoryTree.roots.some((root) => root.id === parentId)
      ? parentId
      : "__root__";

  // 按树形顺序整理本地自定义分类列表（先一级后其下属二级）
  const orderedCustomCategories = useMemo(() => {
    const ordered: NavCategory[] = [];
    const seen = new Set<string>();

    for (const root of categoryTree.roots) {
      if (root.visibility === "private") {
        ordered.push(root);
        seen.add(root.id);
      }
      for (const child of categoryTree.childrenByParent.get(root.id) ?? []) {
        if (child.visibility === "private") {
          ordered.push(child);
          seen.add(child.id);
        }
      }
    }

    for (const cat of categories) {
      if (cat.visibility === "private" && !seen.has(cat.id)) {
        ordered.push(cat);
      }
    }

    return ordered;
  }, [categories, categoryTree]);

  const getCategoryBookmarkCount = (cat: NavCategory): number => {
    const direct = itemCountsByCategory[cat.id] ?? 0;
    if (cat.parentId) return direct;
    const children = categoryTree.childrenByParent.get(cat.id) ?? [];
    return (
      direct +
      children.reduce(
        (sum, child) => sum + (itemCountsByCategory[child.id] ?? 0),
        0
      )
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setStatusMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError(t.categoryModal.categoryNameError);
      return;
    }

    setSubmitting(true);
    try {
      const created = await onAddCategory({
        name: trimmedName,
        description: description.trim() || undefined,
        parentId: activeParentId === "__root__" ? undefined : activeParentId,
        icon,
        visibility: "private",
      });
      setName("");
      setDescription("");
      setStatusMessage(
        t.categoryModal.categoryCreated.replace(
          "{name}",
          localize(created.name)
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteCategory) return;
    await onDeleteCategory(pendingDeleteCategory.id);
    setPendingDeleteCategory(null);
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setError(null);
            setStatusMessage(null);
            onClose();
          }
        }}
      >
        <DialogContent className="max-w-lg" closeLabel={t.actions.close}>
          <DialogHeader>
            <DialogTitle>{t.categoryModal.title}</DialogTitle>
            <DialogDescription>{t.categoryModal.subtitle}</DialogDescription>
          </DialogHeader>

          {/* 上方：新增分类表单 */}
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
              {t.categoryModal.addSectionTitle}
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.categoryModal.parentCategory}
                </label>
                <Select
                  value={activeParentId}
                  onValueChange={(value) => {
                    setParentId(value);
                    if (value !== "__root__") {
                      const parentIcon =
                        categoryTree.categoryById.get(value)?.icon;
                      if (
                        parentIcon &&
                        CATEGORY_ICON_OPTIONS.includes(
                          parentIcon as CategoryIconName
                        )
                      ) {
                        setIcon(parentIcon as CategoryIconName);
                      }
                    }
                  }}
                >
                  <SelectTrigger aria-label={t.categoryModal.parentCategory}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__root__">
                      {t.categoryModal.asRootCategory}
                    </SelectItem>
                    {categoryTree.roots.map((root) => (
                      <SelectItem key={root.id} value={root.id}>
                        <span className="flex items-center gap-2">
                          <CategoryIcon
                            name={root.icon}
                            className="h-4 w-4 shrink-0 text-accent-text"
                          />
                          <span className="truncate">
                            {localize(root.name)}
                          </span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.categoryModal.categoryName}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={t.categoryModal.categoryNamePlaceholder}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.categoryModal.categoryDesc}
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t.categoryModal.categoryDescPlaceholder}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.categoryModal.categoryIcon}
              </label>
              <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
                {CATEGORY_ICON_OPTIONS.map((iconKey) => {
                  const selected = icon === iconKey;
                  const label = t.categoryModal.iconLabels[iconKey];
                  return (
                    <Tooltip key={iconKey}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => setIcon(iconKey)}
                          aria-label={label}
                          aria-pressed={selected}
                          className={`flex h-9 w-full cursor-pointer items-center justify-center rounded-xl transition ${
                            selected
                              ? "bg-accent-soft text-accent-text"
                              : "bg-surface-muted text-slate-500 hover:bg-surface-hover hover:text-foreground dark:text-slate-400"
                          }`}
                        >
                          <CategoryIcon name={iconKey} className="h-4 w-4" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="top">{label}</TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            )}

            {statusMessage && (
              <p className="rounded-xl bg-accent-soft px-3 py-2 text-xs font-medium text-accent-text">
                {statusMessage}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover disabled:opacity-50 sm:text-sm"
              >
                <FolderPlus className="h-4 w-4" />
                <span>{t.categoryModal.addButton}</span>
              </button>
            </div>
          </form>

          {/* 下方：我的自定义分类列表 */}
          <div className="mt-5 space-y-2.5">
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
              {t.categoryModal.customCategoriesList}
            </p>

            {orderedCustomCategories.length > 0 ? (
              <div className="max-h-56 space-y-2 overflow-y-auto pr-0.5">
                {orderedCustomCategories.map((cat) => {
                  const parent = cat.parentId
                    ? categoryTree.categoryById.get(cat.parentId)
                    : undefined;
                  const count = getCategoryBookmarkCount(cat);
                  const hierarchyBadge = parent
                    ? t.categoryModal.childOfBadge.replace(
                        "{parent}",
                        localize(parent.name)
                      )
                    : t.categoryModal.rootBadge;

                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-surface-muted/75 px-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                          <CategoryIcon name={cat.icon} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-medium text-foreground">
                              {localize(cat.name)}
                            </span>
                            <span className="rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                              {hierarchyBadge}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {t.categoryModal.bookmarkCount.replace(
                              "{count}",
                              String(count)
                            )}
                          </p>
                        </div>
                      </div>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteCategory(cat)}
                            aria-label={t.categoryModal.deleteCategory}
                            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-500/12 hover:text-red-600 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="left">
                          {t.categoryModal.deleteCategory}
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl bg-surface-muted/60 px-3.5 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                {t.categoryModal.noCustomCategories}
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(pendingDeleteCategory)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setPendingDeleteCategory(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t.categoryModal.deleteCategoryTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t.categoryModal.deleteCategoryConfirm.replace(
                "{name}",
                localize(pendingDeleteCategory?.name)
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.actions.cancel}</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>
              {t.actions.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
