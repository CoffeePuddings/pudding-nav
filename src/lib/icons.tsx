import {
  BookOpen,
  Bookmark,
  Briefcase,
  Code2,
  Compass,
  Folder,
  Globe,
  Palette,
  Sparkles,
  Star,
  Terminal,
  Wrench,
} from "lucide-react";

export const CATEGORY_ICONS = {
  folder: Folder,
  code: Code2,
  wrench: Wrench,
  palette: Palette,
  compass: Compass,
  bookmark: Bookmark,
  globe: Globe,
  sparkles: Sparkles,
  book: BookOpen,
  terminal: Terminal,
  briefcase: Briefcase,
  star: Star,
} as const;

export type CategoryIconName = keyof typeof CATEGORY_ICONS;

export const CATEGORY_ICON_OPTIONS = Object.keys(
  CATEGORY_ICONS
) as CategoryIconName[];

interface CategoryIconProps {
  name?: string;
  className?: string;
}

/**
 * 将种子数据与自定义分类中的 icon 字符串映射为对应的 Lucide 图标组件。
 */
export function CategoryIcon({
  name,
  className = "h-4 w-4",
}: CategoryIconProps) {
  const IconComponent =
    (name && CATEGORY_ICONS[name as CategoryIconName]) || Folder;
  return <IconComponent className={className} />;
}
