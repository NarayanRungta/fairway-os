"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export function SearchInput({
  placeholder,
  queryKey = "q",
}: {
  placeholder: string;
  queryKey?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentValue = searchParams.get(queryKey) ?? "";

  return (
    <div className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
      <Input
        defaultValue={currentValue}
        placeholder={placeholder}
        className="pl-9"
        onChange={(event) => {
          const value = event.target.value;

          startTransition(() => {
            const next = new URLSearchParams(searchParams.toString());
            if (value) {
              next.set(queryKey, value);
            } else {
              next.delete(queryKey);
            }

            const query = next.toString();
            router.replace(query ? `${pathname}?${query}` : pathname);
          });
        }}
      />
      {isPending ? (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)]">
          ...
        </span>
      ) : null}
    </div>
  );
}
