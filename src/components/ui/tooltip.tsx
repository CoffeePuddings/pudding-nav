"use client";

import type { ComponentProps } from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

function TooltipProvider(
  props: ComponentProps<typeof TooltipPrimitive.Provider>
) {
  return (
    <TooltipPrimitive.Provider data-slot="tooltip-provider" {...props} />
  );
}

function Tooltip(props: ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

function TooltipTrigger(
  props: ComponentProps<typeof TooltipPrimitive.Trigger>
) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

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
