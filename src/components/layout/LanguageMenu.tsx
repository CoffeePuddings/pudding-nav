"use client";

import { ChevronDown, Languages } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import {
  LOCALE_META,
  LOCALE_OPTIONS,
  type Locale,
} from "@/lib/i18n/dictionaries";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface LanguageMenuProps {
  placement?: "up" | "down";
}

/**
 * 语言下拉菜单（基于 Radix DropdownMenu）：
 * - 支持向上或向下弹出，层级高于 Popover 以便嵌套在设置面板内正常展示
 */
export function LanguageMenu({ placement = "down" }: LanguageMenuProps) {
  const { locale, setLocale, t } = useI18n();
  const currentOption = LOCALE_META[locale];

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t.actions.language}
          title={t.actions.language}
          className="group inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-surface-muted px-2.5 py-2 text-[13px] font-medium text-slate-700 transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 dark:text-slate-200"
        >
          <Languages className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{currentOption.label}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-150 group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side={placement === "up" ? "top" : "bottom"}
        align="end"
        sideOffset={8}
        className="w-40"
      >
        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={(nextLocale) => setLocale(nextLocale as Locale)}
        >
          {LOCALE_OPTIONS.map((option) => (
            <DropdownMenuRadioItem key={option.code} value={option.code}>
              <span className="truncate">{option.label}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
