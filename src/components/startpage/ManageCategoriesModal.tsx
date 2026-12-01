"use client";

import { useMemo, useState, type FormEvent } from "react";
import { FolderPlus, Pencil, Save, Trash2 } from "lucide-react";
import type {
  CreateNavCategoryInput,
  NavCategory,
  UpdateNavCategoryInput,
} from "@/lib/data/schema";
import { buildCategoryTree } from "@/lib/data/category-tree";
import { useI18n } from "@/lib/i18n/context";
import {
  CATEGORY_ICON_OPTIONS,
  CategoryIcon,
  type CategoryIconName,
} from "@/lib/icons";
import {
  LocalizedTextInput,
  buildLocalizedTextFromDraft,
  createEmptyLocalizedDraft,
  toLocalizedDraft,
  type LocalizedDraft,
} from "@/components/common/LocalizedTextInput";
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
  onUpdateCategory: (
    id: string,
    input: UpdateNavCategoryInput
  ) => Promise<NavCategory | null>;
  onDeleteCategory: (id: string) => Promise<void>;
}

const INPUT_CLASS =
  "w-full rounded-xl bg-surface-muted px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-accent/35 dark:placeholder:text-slate-500";

/**
 * 解析表单中可选的整数排序值，留空返回 `undefined` 交由仓储层自动递增分配。
 */
function parseOptionalSortOrder(raw: string): {
  valid: boolean;
  value?: number;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, value: undefined };
  if (!/^-?\d+$/.test(trimmed)) return { valid: false };
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed)) return { valid: false };
  return { valid: true, value: parsed };
}

/**
 * 分类管理弹窗组件：支持新建自定义一级/二级分类、编辑全部分类多语言/排序/图标，以及删除自定义分类。
 */
export function ManageCategoriesModal({
  open,
  categories,
  itemCountsByCategory,
  onClose,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
}: ManageCategoriesModalProps) {
  const { locale, t, localize } = useI18n();

  const categoryTree = useMemo(
    () => buildCategoryTree(categories),
    [categories]
  );

  const [editingCategory, setEditingCategory] = useState<NavCategory | null>(
    null
  );
  const [parentId, setParentId] = useState("__root__");
  const [nameDraft, setNameDraft] = useState<LocalizedDraft>(() =>
    createEmptyLocalizedDraft()
  );
  const [descriptionDraft, setDescriptionDraft] = useState<LocalizedDraft>(() =>
    createEmptyLocalizedDraft()
  );
  const [sortOrderText, setSortOrderText] = useState("");
  const [icon, setIcon] = useState<CategoryIconName>("folder");
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pendingDeleteCategory, setPendingDeleteCategory] =
    useState<NavCategory | null>(null);

  const isEditing = Boolean(editingCategory);
  const editingHasChildren = Boolean(
    editingCategory &&
      (categoryTree.childrenByParent.get(editingCategory.id)?.length ?? 0) > 0
  );

  const selectableParentRoots = useMemo(
    () =>
      categoryTree.roots.filter((root) => root.id !== editingCategory?.id),
    [categoryTree.roots, editingCategory?.id]
  );

  const activeParentId =
    !editingHasChildren &&
    parentId !== "__root__" &&
    selectableParentRoots.some((root) => root.id === parentId)
      ? parentId
      : "__root__";

  // 按树形顺序整理全部分类列表（先一级后其下属二级，均支持编辑，自定义分类支持删除）
  const orderedCategories = useMemo(() => {
    const ordered: NavCategory[] = [];
    const seen = new Set<string>();

    for (const root of categoryTree.roots) {
      ordered.push(root);
      seen.add(root.id);
      for (const child of categoryTree.childrenByParent.get(root.id) ?? []) {
        ordered.push(child);
        seen.add(child.id);
      }
    }

    for (const cat of categories) {
      if (!seen.has(cat.id)) {
        ordered.push(cat);
      }
    }

    return ordered;
  }, [categories, categoryTree]);

  /**
   * 统计分类下的可见书签数（若为一级分类，则汇总自身及其全部二级子分类下的数量）。
   */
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

  /**
   * 将分类表单恢复为空白“新建分类”模式。
   */
  const resetFormToCreate = () => {
    setEditingCategory(null);
    setParentId("__root__");
    setNameDraft(createEmptyLocalizedDraft());
    setDescriptionDraft(createEmptyLocalizedDraft());
    setSortOrderText("");
    setIcon("folder");
    setError(null);
  };

  /**
   * 点击列表中的编辑按钮时回填对应分类的名称、简介、排序、层级与图标到表单中。
   */
  const handleStartEdit = (cat: NavCategory) => {
    setEditingCategory(cat);
    setParentId(cat.parentId ?? "__root__");
    setNameDraft(toLocalizedDraft(cat.name, locale));
    setDescriptionDraft(toLocalizedDraft(cat.description, locale));
    setSortOrderText(String(cat.sortOrder));
    const resolvedIcon =
      cat.icon && CATEGORY_ICON_OPTIONS.includes(cat.icon as CategoryIconName)
        ? (cat.icon as CategoryIconName)
        : "folder";
    setIcon(resolvedIcon);
    setError(null);
    setStatusMessage(null);
  };

  /**
   * 校验多语言分类名与排序值，按当前模式创建新分类或保存对已有分类的修改。
   */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setStatusMessage(null);

    const localizedName = buildLocalizedTextFromDraft(nameDraft);
    const localizedDesc = buildLocalizedTextFromDraft(descriptionDraft);

    if (!localizedName) {
      setError(t.categoryModal.categoryNameError);
      return;
    }

    const parsedSort = parseOptionalSortOrder(sortOrderText);
    if (!parsedSort.valid) {
      setError(t.categoryModal.sortOrderError);
      return;
    }

    setSubmitting(true);
    try {
      if (editingCategory) {
        const updated = await onUpdateCategory(editingCategory.id, {
          name: localizedName,
          description: localizedDesc,
          parentId: activeParentId === "__root__" ? undefined : activeParentId,
          icon,
          sortOrder: parsedSort.value,
        });
        resetFormToCreate();
        if (updated) {
          setStatusMessage(
            t.categoryModal.categoryUpdated.replace(
              "{name}",
              localize(updated.name)
            )
          );
        }
      } else {
        const created = await onAddCategory({
          name: localizedName,
          description: localizedDesc,
          parentId: activeParentId === "__root__" ? undefined : activeParentId,
          icon,
          sortOrder: parsedSort.value,
          visibility: "private",
        });
        setNameDraft(createEmptyLocalizedDraft());
        setDescriptionDraft(createEmptyLocalizedDraft());
        setSortOrderText("");
        setStatusMessage(
          t.categoryModal.categoryCreated.replace(
            "{name}",
            localize(created.name)
          )
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * 二次确认删除自定义分类，若当前正在编辑该分类则先退出编辑态。
   */
  const handleConfirmDelete = async () => {
    if (!pendingDeleteCategory) return;
    if (editingCategory?.id === pendingDeleteCategory.id) {
      resetFormToCreate();
    }
    await onDeleteCategory(pendingDeleteCategory.id);
    setPendingDeleteCategory(null);
  };

  const formKey = editingCategory
    ? `${editingCategory.id}:${editingCategory.updatedAt}`
    : "create";

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            resetFormToCreate();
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

          {/* 上方：新增 / 编辑分类表单 */}
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                {isEditing
                  ? t.categoryModal.editSectionTitle
                  : t.categoryModal.addSectionTitle}
              </p>
              {isEditing && (
                <button
                  type="button"
                  onClick={resetFormToCreate}
                  className="cursor-pointer rounded-lg px-2 py-0.5 text-xs font-medium text-slate-500 transition hover:bg-surface-muted hover:text-foreground dark:text-slate-400"
                >
                  {t.categoryModal.cancelEditButton}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.categoryModal.parentCategory}
                </label>
                <Select
                  value={activeParentId}
                  disabled={editingHasChildren}
                  onValueChange={(value) => {
                    setParentId(value);
                    if (!isEditing && value !== "__root__") {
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
                    {selectableParentRoots.map((root) => (
                      <SelectItem key={root.id} value={root.id}>
                        <span className="flex items-center gap-2">
                          <CategoryIcon
                            name={root.icon}
                            className="h-4 w-4 shrink-0 text-accent-text"
                          />
                          <span className="truncate">{localize(root.name)}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.categoryModal.categorySortOrder}
                </label>
                <input
                  type="number"
                  step={1}
                  value={sortOrderText}
                  onChange={(e) => {
                    setSortOrderText(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={t.categoryModal.categorySortOrderPlaceholder}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <LocalizedTextInput
              key={`cat-name-${formKey}`}
              label={t.categoryModal.categoryName}
              value={nameDraft}
              onChange={(next) => {
                setNameDraft(next);
                if (error) setError(null);
              }}
              placeholder={t.categoryModal.categoryNamePlaceholder}
            />

            <LocalizedTextInput
              key={`cat-desc-${formKey}`}
              label={t.categoryModal.categoryDesc}
              value={descriptionDraft}
              onChange={setDescriptionDraft}
              placeholder={t.categoryModal.categoryDescPlaceholder}
            />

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

            <div className="flex items-center justify-end gap-2">
              {isEditing && (
                <button
                  type="button"
                  onClick={resetFormToCreate}
                  className="cursor-pointer rounded-xl bg-surface-muted px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-surface-hover dark:text-slate-200 sm:text-sm"
                >
                  {t.actions.cancel}
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover disabled:opacity-50 sm:text-sm"
              >
                {isEditing ? (
                  <>
                    <Save className="h-4 w-4" />
                    <span>{t.categoryModal.saveChangesButton}</span>
                  </>
                ) : (
                  <>
                    <FolderPlus className="h-4 w-4" />
                    <span>{t.categoryModal.addButton}</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* 下方：全部分类列表（均支持编辑多语言，自定义分类支持删除） */}
          <div className="mt-5 space-y-2.5">
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
              {t.categoryModal.allCategoriesList}
            </p>

            {orderedCategories.length > 0 ? (
              <div className="max-h-56 space-y-2 overflow-y-auto pr-0.5">
                {orderedCategories.map((cat) => {
                  const parent = cat.parentId
                    ? categoryTree.categoryById.get(cat.parentId)
                    : undefined;
                  const count = getCategoryBookmarkCount(cat);
                  const isPrivate = cat.visibility === "private";
                  const isBeingEdited = editingCategory?.id === cat.id;
                  const hierarchyBadge = parent
                    ? t.categoryModal.childOfBadge.replace(
                        "{parent}",
                        localize(parent.name)
                      )
                    : t.categoryModal.rootBadge;

                  return (
                    <div
                      key={cat.id}
                      className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition ${
                        isBeingEdited
                          ? "bg-accent-soft/80"
                          : "bg-surface-muted/75"
                      }`}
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
                            {!isPrivate && (
                              <span className="rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                                {t.categoryModal.builtInBadge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {t.categoryModal.bookmarkCount.replace(
                              "{count}",
                              String(count)
                            )}
                            {" · "}
                            {t.categoryModal.sortOrderBadge.replace(
                              "{order}",
                              String(cat.sortOrder)
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              onClick={() => handleStartEdit(cat)}
                              aria-label={t.categoryModal.editCategory}
                              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition ${
                                isBeingEdited
                                  ? "bg-accent text-white"
                                  : "text-slate-400 hover:bg-surface hover:text-foreground"
                              }`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="left">
                            {t.categoryModal.editCategory}
                          </TooltipContent>
                        </Tooltip>

                        {isPrivate && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteCategory(cat)}
                                aria-label={t.categoryModal.deleteCategory}
                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-500/12 hover:text-red-600 dark:hover:text-red-400"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent side="left">
                              {t.categoryModal.deleteCategory}
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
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
