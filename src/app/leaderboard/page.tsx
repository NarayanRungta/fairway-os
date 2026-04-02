import { listCoursesWithStats } from "@/server/services/courses-service";
import { getLeaderboardBySlug } from "@/server/services/courses-service";
import { LeaderboardTable } from "@/components/features/leaderboard-table";
import { WeeklyPoolBoard } from "@/components/features/weekly-pool-board";
import { Card, CardContent } from "@/components/ui/card";
import {
  ensureDefaultPool,
  getLiveWeeklyPool,
  seedPoolParticipantsIfEmpty,
} from "@/server/services/pool-service";

export const metadata = {
  title: "Leaderboard | Fairway OS",
};

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const poolId = await ensureDefaultPool();
  await seedPoolParticipantsIfEmpty(poolId);

  const courses = await listCoursesWithStats();
  const [boards, poolData] = await Promise.all([
    Promise.all(courses.map((course) => getLeaderboardBySlug(course.slug, 25))),
    getLiveWeeklyPool("weekly-skins-showcase"),
  ]);

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">
          Performance ranking
        </p>
        <h1 className="font-[var(--font-display)] text-5xl tracking-tight">Course leaderboards</h1>
        <p className="max-w-2xl text-[var(--muted-foreground)]">
          Latest verified rounds sorted by score to par, total strokes, and putting efficiency.
        </p>
      </section>

      {poolData ? <WeeklyPoolBoard initial={poolData} /> : null}

      <div className="space-y-6">
        {courses.map((course, index) => {
          const board = boards[index];
          return (
            <Card key={course.id}>
              <CardContent className="space-y-3 p-6">
                <h2 className="font-[var(--font-display)] text-3xl">{course.name}</h2>
                <LeaderboardTable entries={board?.entries ?? []} />
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
