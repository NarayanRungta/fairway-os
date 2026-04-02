"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, LayoutDashboard, LogOut } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useAuthSession } from "@/components/layout/auth-provider";
import { signOut } from "@/lib/auth-client";

function initials(name?: string | null) {
  if (!name) return "G";
  const parts = name.split(" ").filter(Boolean);
  if (!parts.length) return "G";
  if (parts.length === 1) return parts[0][0]!.toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserMenu() {
  const { session, isPending } = useAuthSession();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, []);

  if (isPending) {
    return (
      <div className="h-10 w-24 animate-pulse rounded-full bg-[var(--muted)]" aria-hidden="true" />
    );
  }

  if (!session) {
    return (
      <div className="flex items-center gap-2">
        <Button variant="ghost" asChild>
          <Link href="/sign-in">Sign in</Link>
        </Button>
        <Button asChild>
          <Link href="/sign-up">Start free</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-1 transition-colors hover:bg-[var(--muted)]"
        onClick={() => setIsOpen((value) => !value)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="Open account menu"
      >
        <Avatar className="h-8 w-8">
          {session.user.image ? <AvatarImage src={session.user.image} alt={session.user.name ?? "User"} /> : null}
          <AvatarFallback>{initials(session.user.name)}</AvatarFallback>
        </Avatar>
        <ChevronDown className="h-4 w-4 text-[var(--muted-foreground)]" />
      </button>

      {isOpen ? (
        <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] p-2 shadow-[0_18px_44px_rgba(0,0,0,.22)]">
          <div className="border-b border-[var(--border)] px-2 pb-2 pt-1">
            <p className="truncate text-sm font-semibold text-[var(--foreground)]">{session.user.name}</p>
            <p className="truncate text-xs text-[var(--muted-foreground)]">{session.user.email}</p>
          </div>

          <div className="mt-2 grid gap-1">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]"
              onClick={() => setIsOpen(false)}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
            <Link
              href="/bookings"
              className="inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]"
              onClick={() => setIsOpen(false)}
            >
              <CalendarDays className="h-4 w-4" />
              My bookings
            </Link>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-xl px-2 py-2 text-left text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]"
              onClick={async () => {
                setIsOpen(false);
                await signOut();
                router.push("/");
                router.refresh();
              }}
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
