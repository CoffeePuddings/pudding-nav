"use client";

import type { ComponentProps } from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * 全局悬浮提示配置提供者，统一管理延时显示策略。
 */
function TooltipProvider(
  props: ComponentProps<typeof TooltipPrimitive.Provider>
) {
  return (
    <TooltipPrimitive.Provider data-slot="tooltip-provider" {...props} />
  );
}

/**
 * 单个 Tooltip 实例容器（封装 Radix Tooltip.Root）。
 */
function Tooltip(props: ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

/**
 * 悬浮提示触发宿主（封装 Radix Tooltip.Trigger）。
 */
function TooltipTrigger(
  props: ComponentProps<typeof TooltipPrimitive.Trigger>
) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

/**
 * 高对比度悬浮提示气泡内容，支持多方向进出场动画。
 */
function TooltipContent({
  className,
  sideOffset = 8,
  ...props
}: ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn(
          "z-[70] select-none rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-md outline-none origin-[var(--radix-tooltip-content-transform-origin)] not-data-[state=closed]:animate-ui-menu-in-down data-[state=closed]:animate-ui-menu-out-down data-[side=top]:not-data-[state=closed]:animate-ui-menu-in-up data-[side=top]:data-[state=closed]:animate-ui-menu-out-up data-[side=left]:not-data-[state=closed]:animate-ui-menu-in-left data-[side=left]:data-[state=closed]:animate-ui-menu-out-left data-[side=right]:not-data-[state=closed]:animate-ui-menu-in-right data-[side=right]:data-[state=closed]:animate-ui-menu-out-right",
          className
        )}
        {...props}
      />
    </TooltipPrimitive.Portal>
  );
}

export { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent };
