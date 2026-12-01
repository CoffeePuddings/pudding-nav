"use client";

import type { ComponentProps } from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * 折叠面板根容器（封装 Radix Collapsible.Root）。
 */
function Collapsible(
  props: ComponentProps<typeof CollapsiblePrimitive.Root>
) {
  return <CollapsiblePrimitive.Root data-slot="collapsible" {...props} />;
}

/**
 * 折叠面板触发器按钮（封装 Radix Collapsible.Trigger）。
 */
function CollapsibleTrigger(
  props: ComponentProps<typeof CollapsiblePrimitive.Trigger>
) {
  return (
    <CollapsiblePrimitive.Trigger
      data-slot="collapsible-trigger"
      {...props}
    />
  );
}

/**
 * 带展开/收起高度过渡动画的折叠内容区域。
 */
function CollapsibleContent({
  className,
  ...props
}: ComponentProps<typeof CollapsiblePrimitive.Content>) {
  return (
    <CollapsiblePrimitive.Content
      data-slot="collapsible-content"
      className={cn(
        "overflow-hidden data-[state=open]:animate-ui-collapsible-down data-[state=closed]:animate-ui-collapsible-up",
        className
      )}
      {...props}
    />
  );
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
