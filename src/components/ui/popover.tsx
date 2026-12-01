"use client";

import type { ComponentProps } from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * 气泡浮层根容器（封装 Radix Popover.Root）。
 */
function Popover(props: ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

/**
 * 气泡浮层触发器（封装 Radix Popover.Trigger）。
 */
function PopoverTrigger(
  props: ComponentProps<typeof PopoverPrimitive.Trigger>
) {
  return (
    <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />
  );
}

/**
 * 气泡浮层定位锚点（封装 Radix Popover.Anchor）。
 */
function PopoverAnchor(
  props: ComponentProps<typeof PopoverPrimitive.Anchor>
) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

/**
 * 渲染至 Portal 的弹出面板内容容器，附带方向感知弹簧动效。
 */
function PopoverContent({
  className,
  align = "center",
  sideOffset = 12,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "z-50 rounded-2xl bg-surface p-4 text-foreground shadow-xl shadow-slate-900/12 outline-none dark:shadow-black/50 origin-[var(--radix-popover-content-transform-origin)] data-[state=open]:animate-ui-menu-in-down data-[state=closed]:animate-ui-menu-out-down data-[side=top]:data-[state=open]:animate-ui-menu-in-up data-[side=top]:data-[state=closed]:animate-ui-menu-out-up data-[side=left]:data-[state=open]:animate-ui-menu-in-left data-[side=left]:data-[state=closed]:animate-ui-menu-out-left",
          className
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor };
