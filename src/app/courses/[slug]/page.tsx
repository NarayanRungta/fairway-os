import { notFound } from "next/navigation";
import { format } from "date-fns";
import { MapPin, Timer, Waves } from "lucide-react";
import { BookingForm } from "@/components/features/booking-form";
import { LeaderboardTable } from "@/components/features/leaderboard-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getCourseBySlug } from "@/server/services/courses-service";
import { getServerSession } from "@/server/auth-session";
import { formatCurrency } from "@/lib/utils";
import { getCourseWeatherSnapshot } from "@/lib/supabase";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [course, session, weather] = await Promise.all([
    getCourseBySlug(slug),
    getServerSession(),
    getCourseWeatherSnapshot(slug),
  ]);

  if (!course) {
    notFound();
  }

  const nextOpenTeeTime = course.teeTimes.find((item) => item.status === "open" || item.status === "limited");

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <Badge variant="secondary" className="w-fit">
          {course.city}, {course.state}
        </Badge>
        <h1 className="font-[var(--font-display)] text-5xl tracking-tight">{course.name}</h1>
        <p className="max-w-3xl text-[var(--muted-foreground)]">{course.description}</p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Par" value={String(course.par)} icon={<Waves className="h-4 w-4" />} />
          <StatTile label="Yardage" value={`${course.yardage.toLocaleString()} yds`} icon={<Timer className="h-4 w-4" />} />
          <StatTile label="Slope" value={String(course.slope)} icon={<MapPin className="h-4 w-4" />} />
          <StatTile label="Rating" value={course.rating} icon={<Waves className="h-4 w-4" />} />
        </div>

        {weather ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            Course weather: {weather.temperatureF}F, {weather.windMph} mph winds, {weather.condition}.
          </p>
        ) : null}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <CardContent className="space-y-4 p-6">
            <h2 className="font-[var(--font-display)] text-3xl">Upcoming Tee Windows</h2>
            <div className="space-y-3">
              {course.teeTimes.slice(0, 10).map((time) => (
                <div
                  key={time.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--background)] px-4 py-3"
                >
                  <div>
                    <p className="text-xs uppercase tracking-[0.06em] text-[var(--muted-foreground)]">
                      {format(time.startsAt, "EEE, MMM d")}
                    </p>
                    <p className="font-semibold">{format(time.startsAt, "h:mm a")}</p>
                  </div>
                  <div className="text-sm text-[var(--muted-foreground)]">
                    {Math.max(0, time.slots - time.bookedSlots)} spots left
                  </div>
                  <div className="font-semibold text-[var(--foreground)]">{formatCurrency(Number(time.price))}</div>
                  <Badge variant={time.status === "open" ? "success" : "warning"}>{time.status}</Badge>
                </div>
              ))}
            </div>

            <Separator />

            <h3 className="font-[var(--font-display)] text-2xl">Hole by hole</h3>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {course.holes.map((hole) => (
                <div
                  key={hole.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
                >
                  <p className="font-semibold">Hole {hole.holeNumber}</p>
                  <p className="text-[var(--muted-foreground)]">
                    Par {hole.par} • {hole.yardage} yds • HCP {hole.handicapIndex}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {session && nextOpenTeeTime ? (
            <BookingForm teeTimeId={nextOpenTeeTime.id} />
          ) : (
            <Card>
              <CardContent className="p-6 text-sm text-[var(--muted-foreground)]">
                Sign in to reserve this course and receive instant booking confirmations.
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="space-y-3 p-6">
              <h3 className="font-[var(--font-display)] text-2xl">Leaderboard</h3>
              <p className="text-sm text-[var(--muted-foreground)]">
                Verified scorecards ranked by to-par and total strokes.
              </p>
              <LeaderboardTable entries={course.leaderboard} />
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}

function StatTile({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">
          {icon}
          {label}
        </p>
        <p className="font-[var(--font-display)] text-3xl leading-none">{value}</p>
      </CardContent>
    </Card>
  );
}
