import Link from "next/link";

const links = [
  { href: "/courses", label: "Courses" },
  { href: "/tee-times", label: "Tee times" },
  { href: "/bookings", label: "Bookings" },
  { href: "/leaderboard", label: "Leaderboard" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)]/70 bg-[var(--background)]/85">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div>
          <p className="font-[var(--font-display)] text-lg font-semibold text-[var(--foreground)]">Fairway OS</p>
          <p className="text-sm text-[var(--muted-foreground)]">
            Built with Next.js, Better Auth, Drizzle, and Neon PostgreSQL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-semibold text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
