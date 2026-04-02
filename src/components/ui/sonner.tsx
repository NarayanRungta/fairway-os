"use client";

import { Toaster } from "sonner";

export function AppToaster() {
  return (
    <Toaster
      richColors
      position="top-right"
      closeButton
      toastOptions={{
        className: "!bg-[var(--card)] !text-[var(--foreground)] !border-[var(--border)]",
      }}
    />
  );
}
