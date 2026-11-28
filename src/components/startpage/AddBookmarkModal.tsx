"use client";

import {
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { FolderPlus, Upload, X } from "lucide-react";
import {
  ICON_DATA_URL_RE,
  IconUrlSchema,
  MAX_ICON_DATA_URL_LENGTH,
  type CreateNavCategoryInput,
  type CreateNavItemInput,
  type LocalizedText,
  type NavCategory,
  type NavItem,
  type UpdateNavItemInput,
} from "@/lib/data/schema";
import { buildCategoryTree } from "@/lib/data/category-tree";
import { useI18n } from "@/lib/i18n/context";
import type { Locale } from "@/lib/i18n/dictionaries";
import {
  CATEGORY_ICON_OPTIONS,
  CategoryIcon,
  type CategoryIconName,
} from "@/lib/icons";
import { SiteFavicon } from "@/components/common/SiteFavicon";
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
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface AddBookmarkModalProps {
  open: boolean;
  categories: NavCategory[];
  editingItem?: NavItem | null;
  onClose: () => void;
  onSubmit: (input: CreateNavItemInput) => Promise<void>;
  onUpdate?: (
    id: string,
    input: UpdateNavItemInput
  ) => Promise<void | NavItem | null>;
  onCreateCategory: (input: CreateNavCategoryInput) => Promise<NavCategory>;
}

function buildUpdatedLocalizedText(
  original: LocalizedText | undefined,
  nextValue: string,
  locale: Locale
): LocalizedText {
  if (original && typeof original === "object") {
    return {
      ...original,
      [locale]: nextValue,
    };
  }
  return nextValue;
}

const INPUT_CLASS =
  "w-full rounded-xl bg-surface-muted px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-accent/35 dark:placeholder:text-slate-500";

const MAX_RAW_SVG_DATA_URL_LENGTH = 32_000;
const ICON_CANVAS_SIZE = 64;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Invalid file read result"));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to decode image"));
    };
    img.src = objectUrl;
  });
}

async function processLocalIconFile(file: File): Promise<string> {
  if (
    file.type === "image/svg+xml" ||
    file.name.toLowerCase().endsWith(".svg")
  ) {
    const svgDataUrl = await readFileAsDataUrl(file);
    if (
      svgDataUrl.length <= MAX_RAW_SVG_DATA_URL_LENGTH &&
      ICON_DATA_URL_RE.test(svgDataUrl)
    ) {
      return svgDataUrl;
    }
  }

  const img = await loadImageFromFile(file);
  if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    throw new Error("Invalid image dimensions");
  }

  const canvas = document.createElement("canvas");
  canvas.width = ICON_CANVAS_SIZE;
  canvas.height = ICON_CANVAS_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }

  const scale = Math.min(
    ICON_CANVAS_SIZE / img.naturalWidth,
    ICON_CANVAS_SIZE / img.naturalHeight
  );
  const drawWidth = img.naturalWidth * scale;
  const drawHeight = img.naturalHeight * scale;
  const offsetX = (ICON_CANVAS_SIZE - drawWidth) / 2;
  const offsetY = (ICON_CANVAS_SIZE - drawHeight) / 2;

  ctx.clearRect(0, 0, ICON_CANVAS_SIZE, ICON_CANVAS_SIZE);
  ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

  let dataUrl = canvas.toDataURL("image/webp", 0.85);
  if (
    !dataUrl.startsWith("data:image/webp") ||
    dataUrl.length > MAX_ICON_DATA_URL_LENGTH
  ) {
    dataUrl = canvas.toDataURL("image/png");
  }

  if (
    dataUrl.length > MAX_ICON_DATA_URL_LENGTH ||
    !ICON_DATA_URL_RE.test(dataUrl)
  ) {
    throw new Error("Compressed icon exceeds size limit");
  }

  return dataUrl;
}

function getDataUrlSizeKb(dataUrl: string): string {
  const commaIndex = dataUrl.indexOf(",");
  if (commaIndex === -1) return "0.0";
  const base64 = dataUrl.slice(commaIndex + 1);
  const bytes = Math.floor((base64.length * 3) / 4);
  return Math.max(0.1, bytes / 1024).toFixed(1);
}

export function AddBookmarkModal({
  open,
  categories,
  editingItem,
  onClose,
  onSubmit,
  onUpdate,
  onCreateCategory,
}: AddBookmarkModalProps) {
  const { t } = useI18n();

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent className="max-w-md" closeLabel={t.actions.close}>
        <AddBookmarkModalBody
          key={
            editingItem ? `${editingItem.id}:${editingItem.updatedAt}` : "new"
          }
          categories={categories}
          editingItem={editingItem}
          onClose={onClose}
          onSubmit={onSubmit}
          onUpdate={onUpdate}
          onCreateCategory={onCreateCategory}
        />
      </DialogContent>
    </Dialog>
  );
}

interface AddBookmarkModalBodyProps {
  categories: NavCategory[];
  editingItem?: NavItem | null;
  onClose: () => void;
  onSubmit: (input: CreateNavItemInput) => Promise<void>;
  onUpdate?: (
    id: string,
    input: UpdateNavItemInput
  ) => Promise<void | NavItem | null>;
  onCreateCategory: (input: CreateNavCategoryInput) => Promise<NavCategory>;
}

function AddBookmarkModalBody({
  categories,
  editingItem,
  onClose,
  onSubmit,
  onUpdate,
  onCreateCategory,
}: AddBookmarkModalBodyProps) {
  const { locale, t, localize } = useI18n();
  const iconFileInputRef = useRef<HTMLInputElement>(null);
  const pinnedId = useId();
  const isEditing = Boolean(editingItem);

  const categoryTree = useMemo(
    () => buildCategoryTree(categories),
    [categories]
  );

  const defaultLeafCategoryId = useMemo(() => {
    for (const root of categoryTree.roots) {
      const children = categoryTree.childrenByParent.get(root.id);
      if (children && children.length > 0) {
        return children[0].id;
      }
      return root.id;
    }
    return categories[0]?.id ?? "cat_daily";
  }, [categoryTree, categories]);

  const [title, setTitle] = useState(() =>
    editingItem ? localize(editingItem.title) : ""
  );
  const [url, setUrl] = useState(() => editingItem?.url ?? "");
  const [iconUrl, setIconUrl] = useState(() => editingItem?.iconUrl ?? "");
  const [categoryId, setCategoryId] = useState(
    () => editingItem?.categoryId ?? ""
  );
  const [description, setDescription] = useState(() =>
    editingItem?.description ? localize(editingItem.description) : ""
  );
  const [tagsText, setTagsText] = useState(
    () => editingItem?.tags.join(", ") ?? ""
  );
  const [pinned, setPinned] = useState(() =>
    editingItem ? editingItem.pinned : true
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // 弹窗内快捷新建分类状态
  const [quickCatOpen, setQuickCatOpen] = useState(false);
  const [quickCatName, setQuickCatName] = useState("");
  const [quickParentId, setQuickParentId] = useState("__root__");
  const [quickCatIcon, setQuickCatIcon] = useState<CategoryIconName>("folder");
  const [quickCatError, setQuickCatError] = useState<string | null>(null);
  const [quickCreating, setQuickCreating] = useState(false);

  const activeCategoryId =
    categoryId && categoryTree.categoryById.has(categoryId)
      ? categoryId
      : defaultLeafCategoryId;
  const activeQuickParentId =
    quickParentId !== "__root__" &&
    categoryTree.roots.some((root) => root.id === quickParentId)
      ? quickParentId
      : "__root__";
  const isDataUrlIcon = iconUrl.startsWith("data:image/");

  const handleQuickCreateCategory = async () => {
    const trimmedName = quickCatName.trim();
    if (!trimmedName) {
      setQuickCatError(t.addModal.categoryNameError);
      return;
    }

    setQuickCatError(null);
    setQuickCreating(true);
    try {
      const created = await onCreateCategory({
        name: trimmedName,
        parentId:
          activeQuickParentId === "__root__" ? undefined : activeQuickParentId,
        icon: quickCatIcon,
        visibility: "private",
      });
      setCategoryId(created.id);
      setQuickCatName("");
      setQuickParentId("__root__");
      setQuickCatIcon("folder");
      setQuickCatOpen(false);
    } finally {
      setQuickCreating(false);
    }
  };

  const handleIconFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    try {
      const processed = await processLocalIconFile(file);
      setIconUrl(processed);
    } catch {
      setError(t.addModal.iconUploadError);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    const trimmedUrl = url.trim();
    const trimmedIconUrl = iconUrl.trim();
    const trimmedDesc = description.trim();

    if (!trimmedTitle) {
      setError(t.addModal.titleError);
      return;
    }

    const normalizedUrl = /^https?:\/\//i.test(trimmedUrl)
      ? trimmedUrl
      : `https://${trimmedUrl}`;

    try {
      const parsed = new URL(normalizedUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setError(t.addModal.urlError);
        return;
      }
    } catch {
      setError(t.addModal.urlError);
      return;
    }

    if (trimmedIconUrl && !IconUrlSchema.safeParse(trimmedIconUrl).success) {
      setError(t.addModal.iconUrlError);
      return;
    }

    const tags = tagsText
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      if (isEditing && editingItem && onUpdate) {
        await onUpdate(editingItem.id, {
          title: buildUpdatedLocalizedText(
            editingItem.title,
            trimmedTitle,
            locale
          ),
          url: normalizedUrl,
          iconUrl: trimmedIconUrl || undefined,
          categoryId: activeCategoryId,
          description: trimmedDesc
            ? buildUpdatedLocalizedText(
                editingItem.description,
                trimmedDesc,
                locale
              )
            : undefined,
          tags,
          pinned,
        });
      } else {
        await onSubmit({
          title: trimmedTitle,
          url: normalizedUrl,
          iconUrl: trimmedIconUrl || undefined,
          categoryId: activeCategoryId,
          description: trimmedDesc || undefined,
          tags,
          pinned,
          visibility: "private",
        });
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const modalTitle = isEditing ? t.addModal.editTitle : t.addModal.title;
  const modalSubtitle = isEditing
    ? editingItem?.visibility === "public"
      ? t.addModal.editPublicSubtitle
      : t.addModal.editPrivateSubtitle
    : t.addModal.subtitle;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{modalTitle}</DialogTitle>
        <DialogDescription>{modalSubtitle}</DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.addModal.fieldTitle}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.addModal.fieldTitlePlaceholder}
              className={INPUT_CLASS}
              autoFocus
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.addModal.fieldUrl}
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={t.addModal.fieldUrlPlaceholder}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.addModal.fieldIconUrl}
            </label>
            <div className="flex items-center gap-2">
              <SiteFavicon
                size="sm"
                url={url}
                title={title || "P"}
                iconUrl={iconUrl}
              />

              {isDataUrlIcon ? (
                <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl bg-surface-muted px-3 py-2 text-xs text-slate-700 dark:text-slate-200">
                  <span className="truncate font-medium">
                    {t.addModal.localIconReady.replace(
                      "{size}",
                      getDataUrlSizeKb(iconUrl)
                    )}
                  </span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => setIconUrl("")}
                        aria-label={t.addModal.clearIcon}
                        className="shrink-0 cursor-pointer rounded-md p-1 text-slate-400 transition hover:bg-surface-hover hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      {t.addModal.clearIcon}
                    </TooltipContent>
                  </Tooltip>
                </div>
              ) : (
                <input
                  type="text"
                  value={iconUrl}
                  onChange={(e) => setIconUrl(e.target.value)}
                  placeholder={t.addModal.fieldIconUrlPlaceholder}
                  className={INPUT_CLASS}
                />
              )}

              <input
                ref={iconFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon,.ico"
                onChange={handleIconFileChange}
                className="hidden"
              />
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => iconFileInputRef.current?.click()}
                    aria-label={t.addModal.uploadIcon}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-surface-muted px-3 py-2.5 text-xs font-medium text-slate-700 transition hover:bg-surface-hover dark:text-slate-200"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {t.addModal.uploadIcon}
                    </span>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">
                  {t.addModal.uploadIcon}
                </TooltipContent>
              </Tooltip>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.addModal.fieldCategory}
              </label>
              <button
                type="button"
                onClick={() => {
                  setQuickCatOpen((prev) => !prev);
                  setQuickCatError(null);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-medium text-accent-text transition hover:bg-accent-soft"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>{t.addModal.quickNewCategory}</span>
              </button>
            </div>

            <Select value={activeCategoryId} onValueChange={setCategoryId}>
              <SelectTrigger aria-label={t.addModal.fieldCategory}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categoryTree.roots.map((root) => {
                  const children =
                    categoryTree.childrenByParent.get(root.id) ?? [];
                  return (
                    <SelectGroup key={root.id}>
                      <SelectItem value={root.id}>
                        <span className="flex items-center gap-2 font-medium">
                          <CategoryIcon
                            name={root.icon}
                            className="h-4 w-4 shrink-0 text-accent-text"
                          />
                          <span className="truncate">
                            {localize(root.name)}
                          </span>
                        </span>
                      </SelectItem>
                      {children.map((child) => (
                        <SelectItem
                          key={child.id}
                          value={child.id}
                          className="pl-7"
                        >
                          <span className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400/70 dark:bg-slate-500"
                            />
                            <CategoryIcon
                              name={child.icon}
                              className="h-3.5 w-3.5 shrink-0 text-accent-text/80"
                            />
                            <span className="truncate">
                              {localize(child.name)}
                            </span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  );
                })}
              </SelectContent>
            </Select>

            {quickCatOpen && (
              <div className="mt-2 space-y-2.5 rounded-xl bg-surface-muted/75 p-3 animate-ui-fade-in">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={quickCatName}
                    onChange={(e) => setQuickCatName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleQuickCreateCategory();
                      }
                    }}
                    placeholder={t.addModal.categoryNamePlaceholder}
                    className="w-full rounded-xl bg-surface px-3 py-2 text-xs text-foreground outline-none transition placeholder:text-slate-400 focus:ring-2 focus:ring-accent/35 dark:placeholder:text-slate-500"
                  />

                  <Select
                    value={activeQuickParentId}
                    onValueChange={(value) => {
                      setQuickParentId(value);
                      if (value !== "__root__") {
                        const parentIcon =
                          categoryTree.categoryById.get(value)?.icon;
                        if (
                          parentIcon &&
                          CATEGORY_ICON_OPTIONS.includes(
                            parentIcon as CategoryIconName
                          )
                        ) {
                          setQuickCatIcon(parentIcon as CategoryIconName);
                        }
                      }
                    }}
                  >
                    <SelectTrigger
                      aria-label={t.categoryModal.parentCategory}
                      className="bg-surface px-3 py-2 text-xs"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__root__">
                        {t.addModal.asRootCategory}
                      </SelectItem>
                      {categoryTree.roots.map((root) => (
                        <SelectItem key={root.id} value={root.id}>
                          <span className="flex items-center gap-2">
                            <CategoryIcon
                              name={root.icon}
                              className="h-3.5 w-3.5 shrink-0 text-accent-text"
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

                <div className="flex flex-wrap items-center gap-1">
                  {CATEGORY_ICON_OPTIONS.map((iconKey) => {
                    const selected = quickCatIcon === iconKey;
                    const label = t.categoryModal.iconLabels[iconKey];
                    return (
                      <Tooltip key={iconKey}>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => setQuickCatIcon(iconKey)}
                            aria-label={label}
                            aria-pressed={selected}
                            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition ${
                              selected
                                ? "bg-accent-soft text-accent-text"
                                : "bg-surface text-slate-500 hover:bg-surface-hover hover:text-foreground dark:text-slate-400"
                            }`}
                          >
                            <CategoryIcon
                              name={iconKey}
                              className="h-3.5 w-3.5"
                            />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="top">{label}</TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>

                {quickCatError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">
                    {quickCatError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickCatOpen(false);
                      setQuickCatError(null);
                    }}
                    className="cursor-pointer rounded-lg bg-surface px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-surface-hover dark:text-slate-300"
                  >
                    {t.actions.cancel}
                  </button>
                  <button
                    type="button"
                    disabled={quickCreating}
                    onClick={() => void handleQuickCreateCategory()}
                    className="cursor-pointer rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-accent-hover disabled:opacity-50"
                  >
                    {t.addModal.createAndSelect}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.addModal.fieldDesc}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.addModal.fieldDescPlaceholder}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.addModal.fieldTags}
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder={t.addModal.fieldTagsPlaceholder}
              className={INPUT_CLASS}
            />
          </div>

          <label
            htmlFor={pinnedId}
            className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-slate-600 dark:text-slate-300"
          >
            <Checkbox
              id={pinnedId}
              checked={pinned}
              onCheckedChange={(checked) => setPinned(checked === true)}
            />
            <span>{t.addModal.fieldPinned}</span>
          </label>

          {error && (
            <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-surface-muted px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-surface-hover dark:text-slate-200 sm:text-sm"
            >
              {t.actions.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover disabled:opacity-50 sm:text-sm"
            >
              {isEditing ? t.addModal.saveChanges : t.actions.save}
            </button>
          </div>
        </form>
      </>
  );
}
