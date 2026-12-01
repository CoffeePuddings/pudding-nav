"use client";

import type { ComponentProps } from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * 下拉菜单根容器（封装 Radix DropdownMenu.Root）。
 */
function DropdownMenu(
  props: ComponentProps<typeof DropdownMenuPrimitive.Root>
) {
  return <DropdownMenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

/**
 * 下拉菜单触发器按钮。
 */
function DropdownMenuTrigger(
  props: ComponentProps<typeof DropdownMenuPrimitive.Trigger>
) {
  return (
    <DropdownMenuPrimitive.Trigger
      data-slot="dropdown-menu-trigger"
      {...props}
    />
  );
}

/**
 * 渲染至 Portal 的下拉菜单面板容器，支持弹出方向自适应动画。
 */
function DropdownMenuContent({
  className,
  sideOffset = 8,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        sideOffset={sideOffset}
        className={cn(
          "z-[60] flex min-w-[9rem] flex-col gap-1 overflow-hidden rounded-xl bg-surface p-1.5 text-foreground shadow-xl shadow-slate-900/12 dark:shadow-black/50 origin-[var(--radix-dropdown-menu-content-transform-origin)] data-[state=open]:animate-ui-menu-in-down data-[state=closed]:animate-ui-menu-out-down data-[side=top]:data-[state=open]:animate-ui-menu-in-up data-[side=top]:data-[state=closed]:animate-ui-menu-out-up data-[side=left]:data-[state=open]:animate-ui-menu-in-left data-[side=left]:data-[state=closed]:animate-ui-menu-out-left",
          className
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

/**
 * 通用下拉菜单动作条目。
 */
function DropdownMenuItem({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Item>) {
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      className={cn(
        "flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-700 outline-none transition data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-surface-muted dark:text-slate-200 sm:text-sm",
        className
      )}
      {...props}
    />
  );
}

/**
 * 单选菜单分组容器。
 */
function DropdownMenuRadioGroup({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>) {
  return (
    <DropdownMenuPrimitive.RadioGroup
      data-slot="dropdown-menu-radio-group"
      className={cn("flex flex-col gap-1", className)}
      {...props}
    />
  );
}

/**
 * 带右侧对勾指示器的单选菜单项。
 */
function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.RadioItem>) {
  return (
    <DropdownMenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      className={cn(
        "relative flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg px-2.5 py-2 pr-8 text-xs text-slate-700 outline-none transition data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-surface-muted data-[state=checked]:bg-accent-soft data-[state=checked]:font-semibold data-[state=checked]:text-accent-text dark:text-slate-200 sm:text-sm",
        className
      )}
      {...props}
    >
      {children}
      <span className="pointer-events-none absolute right-2.5 flex h-4 w-4 items-center justify-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <Check className="h-3.5 w-3.5 text-accent-text" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
    </DropdownMenuPrimitive.RadioItem>
  );
}

/**
 * 下拉菜单分组标题标签。
 */
function DropdownMenuLabel({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Label>) {
  return (
    <DropdownMenuPrimitive.Label
      data-slot="dropdown-menu-label"
      className={cn(
        "px-2.5 py-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500",
        className
      )}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
};
