"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
      <p className="text-xs uppercase tracking-[0.12em] text-[var(--muted-foreground)]">Something went wrong</p>
      <h1 className="font-[var(--font-display)] text-5xl tracking-tight">Mulligan required</h1>
      <p className="text-[var(--muted-foreground)]">
        We hit an unexpected issue while loading this page.
      </p>
      <Button onClick={() => reset()}>Try again</Button>
    </div>
  );
}
