"use client";

import type { ComponentProps } from "react";
import { AlertDialog as AlertDialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * 二次确认警告弹窗根容器（封装 Radix AlertDialog.Root）。
 */
function AlertDialog(
  props: ComponentProps<typeof AlertDialogPrimitive.Root>
) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

/**
 * 警告弹窗触发器。
 */
function AlertDialogTrigger(
  props: ComponentProps<typeof AlertDialogPrimitive.Trigger>
) {
  return (
    <AlertDialogPrimitive.Trigger
      data-slot="alert-dialog-trigger"
      {...props}
    />
  );
}

/**
 * 警告弹窗 Portal 容器。
 */
function AlertDialogPortal(
  props: ComponentProps<typeof AlertDialogPrimitive.Portal>
) {
  return (
    <AlertDialogPrimitive.Portal
      data-slot="alert-dialog-portal"
      {...props}
    />
  );
}

/**
 * 警告弹窗遮罩层。
 */
function AlertDialogOverlay({
  className,
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
  return (
    <AlertDialogPrimitive.Overlay
      data-slot="alert-dialog-overlay"
      className={cn(
        "fixed inset-0 z-[60] bg-slate-950/45 backdrop-blur-xs data-[state=open]:animate-ui-fade-in data-[state=closed]:animate-ui-fade-out",
        className
      )}
      {...props}
    />
  );
}

/**
 * 警告弹窗主体容器（高 z-index 确保压在常规弹窗之上）。
 */
function AlertDialogContent({
  className,
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Content>) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Content
        data-slot="alert-dialog-content"
        className={cn(
          "fixed top-1/2 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-surface p-5 shadow-2xl outline-none data-[state=open]:animate-ui-dialog-in data-[state=closed]:animate-ui-dialog-out sm:p-6",
          className
        )}
        {...props}
      />
    </AlertDialogPortal>
  );
}

/**
 * 警告弹窗头部布局容器。
 */
function AlertDialogHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("flex flex-col gap-1.5", className)}
      {...props}
    />
  );
}

/**
 * 警告弹窗标题组件。
 */
function AlertDialogTitle({
  className,
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn(
        "text-base font-bold text-foreground sm:text-lg",
        className
      )}
      {...props}
    />
  );
}

/**
 * 警告弹窗说明文字组件。
 */
function AlertDialogDescription({
  className,
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn(
        "text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm",
        className
      )}
      {...props}
    />
  );
}

/**
 * 警告弹窗底部按钮区域。
 */
function AlertDialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn("mt-5 flex items-center justify-end gap-2", className)}
      {...props}
    />
  );
}

/**
 * 破坏性操作确认按钮（默认红色高亮样式）。
 */
function AlertDialogAction({
  className,
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Action>) {
  return (
    <AlertDialogPrimitive.Action
      data-slot="alert-dialog-action"
      className={cn(
        "cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 sm:text-sm",
        className
      )}
      {...props}
    />
  );
}

/**
 * 取消操作按钮。
 */
function AlertDialogCancel({
  className,
  ...props
}: ComponentProps<typeof AlertDialogPrimitive.Cancel>) {
  return (
    <AlertDialogPrimitive.Cancel
      data-slot="alert-dialog-cancel"
      className={cn(
        "cursor-pointer rounded-xl bg-surface-muted px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/35 dark:text-slate-200 sm:text-sm",
        className
      )}
      {...props}
    />
  );
}

export {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
};
