import { redirect } from "next/navigation";
import { StatsGrid } from "@/components/features/stats-grid";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AdminTeeTimeForm } from "@/components/features/admin-tee-time-form";
import { AdminAccessModal } from "@/components/features/admin-access-modal";
import { SubscriptionManager } from "@/components/features/subscription-manager";
import { StablefordScoreForm } from "@/components/features/stableford-score-form";
import { DonationForm } from "@/components/features/donation-form";
import { WinnerProofUpload } from "@/components/features/winner-proof-upload";
import { getServerSession } from "@/server/auth-session";
import {
  getDashboardSummary,
  listBookingsForUser,
  listTopPlayers,
} from "@/server/services/bookings-service";
import { format } from "date-fns";
import { listCoursesWithStats } from "@/server/services/courses-service";
import { listCharities } from "@/server/services/charity-service";
import {
  ensureDefaultPlans,
  getCurrentSubscription,
  getUserFinanceSummary,
  listStablefordScores,
} from "@/server/services/subscription-service";
import {
  getUserDrawParticipationSummary,
  listWinnersForUser,
} from "@/server/services/draw-service";

export const metadata = {
  title: "Dashboard | Fairway OS",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ admin?: string }>;
}) {
  const params = await searchParams;
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in?next=/dashboard");
  }

  const [summary, bookings, topPlayers, courses, plans, currentSubscription, scores, finances, drawSummary, winners, charities] =
    await Promise.all([
      getDashboardSummary(session.user.id),
      listBookingsForUser(session.user.id),
      listTopPlayers(6),
      listCoursesWithStats(),
      ensureDefaultPlans(),
      getCurrentSubscription(session.user.id),
      listStablefordScores(session.user.id),
      getUserFinanceSummary(session.user.id),
      getUserDrawParticipationSummary(session.user.id),
      listWinnersForUser(session.user.id, 6),
      listCharities(),
    ]);

  const defaultCourse = courses[0];
  const defaultStartsAt = "2026-04-02T08:00";
  const isAdmin = session.user.role === "admin";
  const selectedCharity =
    charities.find((item) => item.id === currentSubscription?.charity.id) ??
    charities[0] ??
    null;

  return (
    <div className="space-y-8">
      <AdminAccessModal show={!isAdmin} />
      <section className="space-y-3">
        <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Player center</p>
        <h1 className="font-[var(--font-display)] text-5xl tracking-tight">Welcome, {session.user.name}</h1>
        <p className="max-w-2xl text-[var(--muted-foreground)]">
          Track form, keep bookings on schedule, and benchmark your game against weekly leaders.
        </p>
      </section>

      <StatsGrid
        items={[
          {
            title: "Upcoming bookings",
            value: String(summary.upcomingBookings),
            hint: "Confirmed and checked-in tee times",
          },
          {
            title: "Total rounds",
            value: String(summary.totalRounds),
            hint: "Submitted scorecards",
          },
          {
            title: "Avg to par",
            value:
              summary.averageScoreToPar === null
                ? "N/A"
                : summary.averageScoreToPar > 0
                  ? `+${summary.averageScoreToPar.toFixed(1)}`
                  : summary.averageScoreToPar.toFixed(1),
            trend: summary.averageScoreToPar !== null && summary.averageScoreToPar <= 0 ? "up" : "neutral",
          },
          {
            title: "Draw wins",
            value: String(drawSummary.wins),
            hint: `${drawSummary.entries} total entries`,
          },
          {
            title: "Charity given",
            value: `$${finances.charityGiven.toFixed(2)}`,
            hint: `Subs $${finances.subscriptionPaid.toFixed(2)} • Direct $${finances.directDonations.toFixed(2)}`,
          },
        ]}
      />

      <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <SubscriptionManager plans={plans} charities={charities} current={currentSubscription ?? null} />
        <StablefordScoreForm />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle className="font-[var(--font-display)] text-3xl">Latest Stableford (last 5)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {scores.length ? (
              scores.map((score) => (
                <div
                  key={score.id}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--background)] px-4 py-3"
                >
                  <p className="font-semibold">{format(score.playedAt, "EEE, MMM d yyyy")}</p>
                  <Badge variant="secondary">{score.score} pts</Badge>
                </div>
              ))
            ) : (
              <p className="text-sm text-[var(--muted-foreground)]">No scores yet. Submit your first round above.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-[var(--font-display)] text-3xl">Draw participation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-3">
                <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Entries</p>
                <p className="font-[var(--font-display)] text-3xl leading-none">{drawSummary.entries}</p>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-3">
                <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Wins</p>
                <p className="font-[var(--font-display)] text-3xl leading-none">{drawSummary.wins}</p>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-3">
                <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Pending proof</p>
                <p className="font-[var(--font-display)] text-3xl leading-none">{drawSummary.pendingProof}</p>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-3">
                <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Pending payout</p>
                <p className="font-[var(--font-display)] text-3xl leading-none">{drawSummary.pendingPayout}</p>
              </div>
            </div>
            <p className="text-sm text-[var(--muted-foreground)]">Total paid out to you: ${drawSummary.paidOut.toFixed(2)}</p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle className="font-[var(--font-display)] text-3xl">Your winnings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {winners.length ? (
              winners.map((winner) => (
                <div key={winner.id} className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{winner.draw.monthKey} • {winner.matchCount} match</p>
                    <Badge variant={winner.payoutStatus === "paid" ? "success" : "secondary"}>
                      {winner.payoutStatus}
                    </Badge>
                  </div>
                  <p className="text-sm text-[var(--muted-foreground)]">Payout: ${Number(winner.payoutAmount).toFixed(2)}</p>
                  <div className="mt-2">
                    <WinnerProofUpload winnerId={winner.id} proofStatus={winner.proofStatus} />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-[var(--muted-foreground)]">No winnings yet. Keep posting scores and entering monthly draws.</p>
            )}
          </CardContent>
        </Card>

        {selectedCharity ? (
          <DonationForm charityId={selectedCharity.id} charityName={selectedCharity.name} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="font-[var(--font-display)] text-3xl">Donate directly</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[var(--muted-foreground)]">
                No charity available yet. Ask admin to seed or create one.
              </p>
            </CardContent>
          </Card>
        )}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle className="font-[var(--font-display)] text-3xl">Upcoming schedule</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {bookings.slice(0, 6).map((booking) => (
              <div
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--background)] px-4 py-3"
              >
                <div>
                  <p className="font-semibold">{booking.teeTime.course.name}</p>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    {format(booking.teeTime.startsAt, "EEE, MMM d • h:mm a")}
                  </p>
                </div>
                <Badge variant={booking.status === "confirmed" ? "success" : "secondary"}>{booking.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-[var(--font-display)] text-3xl">Top players</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topPlayers.map((entry, index) => (
              <div
                key={entry.player.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--background)] px-4 py-3"
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold">
                    #{index + 1} {entry.player.name}
                  </p>
                  <p className="font-[var(--font-display)] text-2xl leading-none">
                    {entry.avgScoreToPar > 0 ? `+${entry.avgScoreToPar.toFixed(1)}` : entry.avgScoreToPar.toFixed(1)}
                  </p>
                </div>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {entry.player.homeCourse?.name ?? "No home course"} • {entry.rounds} rounds
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {isAdmin && defaultCourse ? (
        <section>
          <AdminTeeTimeForm courseId={defaultCourse.id} defaultStartsAt={defaultStartsAt} />
        </section>
      ) : null}
    </div>
  );
}
