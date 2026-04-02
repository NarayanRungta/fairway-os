import Link from "next/link";
import { ArrowRight, CalendarDays, ChartNoAxesCombined, ShieldCheck, Trophy } from "lucide-react";
import { HeroVisual } from "@/components/layout/hero-visual";
import { CourseCard } from "@/components/features/course-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { listCoursesWithStats } from "@/server/services/courses-service";
import { listTopPlayers } from "@/server/services/bookings-service";
import { getServerSession } from "@/server/auth-session";
import { listCharities } from "@/server/services/charity-service";

export default async function HomePage() {
  const [session, featuredCourses, topPlayers] = await Promise.all([
    getServerSession(),
    listCoursesWithStats(),
    listTopPlayers(4),
    listCharities({ featuredOnly: true }),
  ]);

  return (
    <div className="space-y-10 pb-6 pt-4 md:space-y-16 md:pb-10">
      <section className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div className="space-y-6">
          <Badge className="rounded-full bg-[var(--secondary)] text-[var(--secondary-foreground)]">
            End-to-end golf operations stack
          </Badge>
          <h1 className="font-[var(--font-display)] text-5xl leading-[1.04] tracking-tight text-[var(--foreground)] md:text-6xl">
            Book, manage, and score every round from one fairway-first platform.
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-[var(--muted-foreground)]">
            Fairway OS combines real-time tee inventory, secure Better Auth sessions, Drizzle-powered
            PostgreSQL workflows, and elegant player dashboards into a single production-ready app.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <Link href={session ? "/dashboard" : "/sign-up"}>
                {session ? "Open dashboard" : "Get started"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/courses">Explore courses</Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Courses</p>
                <p className="mt-2 font-[var(--font-display)] text-3xl">{featuredCourses.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Top golfers</p>
                <p className="mt-2 font-[var(--font-display)] text-3xl">{topPlayers.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Live booking</p>
                <p className="mt-2 font-[var(--font-display)] text-3xl">24/7</p>
              </CardContent>
            </Card>
          </div>
        </div>
        <HeroVisual />
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
              Featured courses
            </p>
            <h2 className="font-[var(--font-display)] text-4xl tracking-tight">Play iconic layouts</h2>
          </div>
          <Button variant="outline" asChild>
            <Link href="/courses">View all courses</Link>
          </Button>
        </div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {featuredCourses.slice(0, 3).map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </section>

      <section className="rounded-[2rem] border border-[var(--border)]/70 bg-[var(--card)] p-6 sm:p-8">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.1em] text-[var(--muted-foreground)]">Featured impact</p>
            <h2 className="font-[var(--font-display)] text-3xl tracking-tight">Support charities through play</h2>
          </div>
          <Button variant="outline" asChild>
            <Link href="/charities">Browse charities</Link>
          </Button>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {featuredCourses.slice(0, 3).map((course) => (
            <div key={course.id} className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="font-semibold">{course.name}</p>
              <p className="text-sm text-[var(--muted-foreground)]">
                Join monthly draws and direct a minimum 10% contribution to your selected charity.
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        <Card>
          <CardContent className="space-y-3 p-6">
            <CalendarDays className="h-6 w-6 text-[var(--primary)]" />
            <h3 className="font-[var(--font-display)] text-2xl">Tee Time Engine</h3>
            <p className="text-sm text-[var(--muted-foreground)]">
              Dynamic status transitions, live inventory updates, and conflict-safe booking workflows.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3 p-6">
            <ChartNoAxesCombined className="h-6 w-6 text-[var(--primary)]" />
            <h3 className="font-[var(--font-display)] text-2xl">Performance Hub</h3>
            <p className="text-sm text-[var(--muted-foreground)]">
              Scorecards, rankings, and trend-aware dashboards for every player profile.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3 p-6">
            <ShieldCheck className="h-6 w-6 text-[var(--primary)]" />
            <h3 className="font-[var(--font-display)] text-2xl">Secure Auth Core</h3>
            <p className="text-sm text-[var(--muted-foreground)]">
              Better Auth session protection with route guarding, server checks, and scalable DB-backed rate limits.
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="rounded-[2rem] border border-[var(--border)]/70 bg-[var(--card)] p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-[var(--primary)]" />
          <h2 className="font-[var(--font-display)] text-3xl">Top players this week</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {topPlayers.map((entry, index) => (
            <div
              key={entry.player.id}
              className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--background)] px-4 py-3"
            >
              <div>
                <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">
                  Rank #{index + 1}
                </p>
                <p className="text-base font-semibold">{entry.player.name}</p>
              </div>
              <div className="text-right">
                <p className="font-[var(--font-display)] text-2xl leading-none">
                  {entry.avgScoreToPar > 0 ? `+${entry.avgScoreToPar.toFixed(1)}` : entry.avgScoreToPar.toFixed(1)}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">avg to par</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
