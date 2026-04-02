import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
      <p className="text-xs uppercase tracking-[0.12em] text-[var(--muted-foreground)]">404</p>
      <h1 className="font-[var(--font-display)] text-5xl tracking-tight">This fairway is out of bounds</h1>
      <p className="text-[var(--muted-foreground)]">
        The page you are looking for does not exist or has moved.
      </p>
      <Button asChild>
        <Link href="/">Return home</Link>
      </Button>
    </div>
  );
}
