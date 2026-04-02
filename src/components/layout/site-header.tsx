import Link from "next/link";
import { Flag, Trophy } from "lucide-react";
import { UserMenu } from "@/components/layout/user-menu";

const navItems = [
  { href: "/courses", label: "Courses" },
  { href: "/charities", label: "Charities" },
  { href: "/tee-times", label: "Tee Times" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/scorecards", label: "Scorecards" },
  { href: "/admin", label: "Admin" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)]/80 bg-[color:var(--background)]/85 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6 lg:px-8">
        <Link href="/" className="group inline-flex min-w-0 items-center gap-3 pr-2 sm:pr-4">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[0_8px_24px_rgba(18,91,56,.24)]">
            <Flag className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-[var(--font-display)] text-lg font-semibold leading-none text-[var(--foreground)]">
              Fairway OS
            </span>
            <span className="block truncate text-xs text-[var(--muted-foreground)]">Golf operations platform</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-sm font-semibold text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/leaderboard"
            className="ml-2 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-4 py-2 text-sm font-semibold text-[var(--foreground)]"
          >
            <Trophy className="h-4 w-4 text-[var(--primary)]" />
            Weekly standings
          </Link>
        </nav>

        <UserMenu />
      </div>
    </header>
  );
}
