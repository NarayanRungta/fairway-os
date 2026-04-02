import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AdminPoolControls } from "@/components/features/admin-pool-controls";
import { DrawAdminControls } from "@/components/features/draw-admin-controls";
import { WinnerAdminActions } from "@/components/features/winner-admin-actions";
import { AdminCharityManager } from "@/components/features/admin-charity-manager";
import { getServerSession } from "@/server/auth-session";
import {
  ensureDefaultPool,
  getLiveWeeklyPool,
  getPoolAdminOverview,
  getTopPoolMovers,
  seedPoolParticipantsIfEmpty,
} from "@/server/services/pool-service";
import { listCoursesWithStats } from "@/server/services/courses-service";
import { AdminTeeTimeForm } from "@/components/features/admin-tee-time-form";
import { listCharities } from "@/server/services/charity-service";
import {
  buildDrawEntriesFromLatestScores,
  computeDrawStats,
  computePrizePoolForDraw,
  ensureCurrentDraw,
  getDrawByMonth,
  listWinners,
} from "@/server/services/draw-service";
import {
  getSubscriptionStats,
  listAdminUsers,
} from "@/server/services/subscription-service";

export const metadata = {
  title: "Admin Dashboard | Fairway OS",
};

export default async function AdminPage() {
  const session = await getServerSession();

  if (!session) {
    redirect("/sign-in?next=/admin");
  }

  if (session.user.role !== "admin") {
    redirect("/dashboard?admin=denied");
  }

  const poolId = await ensureDefaultPool();
  await seedPoolParticipantsIfEmpty(poolId);

  const monthKey = `${new Date().getUTCFullYear()}-${String(new Date().getUTCMonth() + 1).padStart(2, "0")}`;
  const draw = await ensureCurrentDraw(monthKey);
  await computePrizePoolForDraw(draw.id);
  await buildDrawEntriesFromLatestScores(draw.id);

  const [overview, poolData, courses, drawData, winners, charities, subStats, drawStats, users] = await Promise.all([
    getPoolAdminOverview(),
    getLiveWeeklyPool("weekly-skins-showcase"),
    listCoursesWithStats(),
    getDrawByMonth(monthKey),
    listWinners(),
    listCharities(),
    getSubscriptionStats(),
    computeDrawStats(),
    listAdminUsers(20),
  ]);

  const movers = poolData ? await getTopPoolMovers(poolData.pool.id) : [];

  const defaultCourse = courses[0];

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Operations center</p>
        <h1 className="font-[var(--font-display)] text-5xl tracking-tight">Admin Dashboard</h1>
        <p className="max-w-2xl text-[var(--muted-foreground)]">
          Control weekly pool lifecycles, trigger simulation updates, and manage tee inventory.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Overview label="Live pools" value={String(overview.livePools)} />
        <Overview label="Scheduled pools" value={String(overview.scheduledPools)} />
        <Overview label="Participants" value={String(overview.participants)} />
        <Overview label="Active picks" value={String(overview.activePicks)} />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Overview label="Active subscribers" value={String(subStats.activeSubscribers)} />
        <Overview label="Revenue" value={`$${subStats.totalRevenue.toFixed(2)}`} />
        <Overview label="Charity funded" value={`$${subStats.totalCharity.toFixed(2)}`} />
        <Overview label="Paid out" value={`$${drawStats.paidOut.toFixed(2)}`} />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <CardHeader>
            <CardTitle className="font-[var(--font-display)] text-3xl">Weekly Pool Movers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {movers.map((mover) => (
              <div
                key={mover.participantId}
                className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--background)] px-4 py-3"
              >
                <p className="font-semibold">
                  #{mover.rank} {mover.name}
                </p>
                <Badge variant={mover.score <= 0 ? "success" : "secondary"}>
                  {mover.score > 0 ? `+${mover.score}` : mover.score}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {poolData ? (
          <AdminPoolControls poolId={poolData.pool.id} poolStatus={poolData.pool.status} />
        ) : null}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        {drawData ? (
          <Card>
            <CardHeader>
              <CardTitle className="font-[var(--font-display)] text-3xl">Monthly draw</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                <p className="font-semibold">{drawData.monthKey}</p>
                <p className="text-sm text-[var(--muted-foreground)]">Status: {drawData.status}</p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Numbers: {drawData.numbers.join(" - ")}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  Prize pool ${Number(drawData.totalPrizePool).toFixed(2)}
                </p>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-sm">
                  5-match: ${Number(drawData.fiveMatchPool).toFixed(2)}
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-sm">
                  4-match: ${Number(drawData.fourMatchPool).toFixed(2)}
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 text-sm">
                  3-match: ${Number(drawData.threeMatchPool).toFixed(2)}
                </div>
              </div>
            </CardContent>
          </Card>
        ) : null}

        <DrawAdminControls drawId={draw.id} />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle className="font-[var(--font-display)] text-3xl">Winner verification</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {winners.length ? (
              winners.slice(0, 12).map((winner) => (
                <div key={winner.id} className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">
                      {winner.user.name} • {winner.draw.monthKey}
                    </p>
                    <Badge variant={winner.proofStatus === "approved" ? "success" : "secondary"}>
                      proof: {winner.proofStatus}
                    </Badge>
                  </div>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Match {winner.matchCount} • payout ${Number(winner.payoutAmount).toFixed(2)} • payout status {winner.payoutStatus}
                  </p>
                  <div className="mt-2">
                    <WinnerAdminActions
                      winnerId={winner.id}
                      proofStatus={winner.proofStatus}
                      payoutStatus={winner.payoutStatus}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-[var(--muted-foreground)]">No winners yet for current seed data.</p>
            )}
          </CardContent>
        </Card>

        <AdminCharityManager
          charities={charities.map((item) => ({
            id: item.id,
            name: item.name,
            slug: item.slug,
            isFeatured: item.isFeatured,
          }))}
        />
      </section>

      <section>
        <Card>
          <CardHeader>
            <CardTitle className="font-[var(--font-display)] text-3xl">Users overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {users.map((entry) => (
              <div
                key={entry.id}
                className="grid gap-1 rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 md:grid-cols-[1fr_auto_auto] md:items-center"
              >
                <div>
                  <p className="font-semibold">{entry.name}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{entry.email}</p>
                </div>
                <p className="text-sm text-[var(--muted-foreground)]">
                  {entry.subscription
                    ? `${entry.subscription.planName} (${entry.subscription.status})`
                    : "No subscription"}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  {entry.latestScore
                    ? `Latest stableford ${entry.latestScore.score}`
                    : "No stableford score"}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {defaultCourse ? (
        <section>
          <AdminTeeTimeForm courseId={defaultCourse.id} defaultStartsAt="2026-04-03T08:00" />
        </section>
      ) : null}
    </div>
  );
}

function Overview({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="space-y-2 p-5">
        <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">{label}</p>
        <p className="font-[var(--font-display)] text-4xl leading-none">{value}</p>
      </CardContent>
    </Card>
  );
}
