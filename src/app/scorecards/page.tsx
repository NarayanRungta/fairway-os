import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getServerSession } from "@/server/auth-session";
import { db } from "@/db";
import { scorecard } from "@/db/schema";
import { format } from "date-fns";

export const metadata = {
  title: "Scorecards | Fairway OS",
};

export default async function ScorecardsPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in?next=/scorecards");
  }

  const scorecards = await db.query.scorecard.findMany({
    where: eq(scorecard.userId, session.user.id),
    with: {
      course: {
        columns: {
          name: true,
          city: true,
          state: true,
          par: true,
        },
      },
    },
    orderBy: [desc(scorecard.playedAt)],
    limit: 40,
  });

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Rounds</p>
          <h1 className="font-[var(--font-display)] text-5xl tracking-tight">Scorecards</h1>
          <p className="max-w-2xl text-[var(--muted-foreground)]">
            Every submitted round with scoring and short-game metrics.
          </p>
        </div>

        <Button asChild>
          <Link href="/scorecards/new">Submit new scorecard</Link>
        </Button>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {scorecards.map((item) => (
          <Card key={item.id}>
            <CardContent className="space-y-3 p-5">
              <div>
                <p className="font-[var(--font-display)] text-2xl">{item.course.name}</p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  {item.course.city}, {item.course.state}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <Stat label="Played" value={format(item.playedAt, "MMM d, yyyy")} />
                <Stat label="Status" value={item.status} />
                <Stat label="Total strokes" value={String(item.totalStrokes)} />
                <Stat label="To par" value={item.totalStrokes - item.course.par >= 0 ? `+${item.totalStrokes - item.course.par}` : String(item.totalStrokes - item.course.par)} />
                <Stat label="Putts" value={String(item.totalPutts)} />
                <Stat label="Fairways" value={String(item.fairwaysHit)} />
              </div>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2">
      <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}
