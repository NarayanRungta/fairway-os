import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  drawEntry,
  drawWinner,
  monthlyDraw,
  stablefordScore,
  subscriptionPayment,
  userSubscription,
} from "@/db/schema";
import { AppError } from "@/server/errors";

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function uniqueRandomNumbers(count: number, min: number, max: number) {
  const result = new Set<number>();
  while (result.size < count) {
    result.add(randomInt(min, max));
  }
  return [...result].sort((a, b) => a - b);
}

function scoreToDrawNumber(score: number) {
  const normalized = Math.max(1, Math.min(45, score));
  return normalized;
}

function matchCount(entry: number[], drawNumbers: number[]) {
  const set = new Set(drawNumbers);
  let matches = 0;
  for (const number of entry) {
    if (set.has(number)) matches += 1;
  }
  return matches;
}

async function getPreviousJackpotCarryOut() {
  const previous = await db.query.monthlyDraw.findFirst({
    where: eq(monthlyDraw.status, "published"),
    orderBy: [desc(monthlyDraw.monthKey)],
    columns: {
      jackpotCarryOut: true,
    },
  });

  return Number(previous?.jackpotCarryOut ?? "0");
}

export async function ensureCurrentDraw(monthKey: string) {
  const existing = await db.query.monthlyDraw.findFirst({
    where: eq(monthlyDraw.monthKey, monthKey),
  });

  if (existing) {
    return existing;
  }

  const carry = await getPreviousJackpotCarryOut();

  const [created] = await db
    .insert(monthlyDraw)
    .values({
      id: crypto.randomUUID(),
      monthKey,
      logic: "random",
      status: "draft",
      numbers: uniqueRandomNumbers(5, 1, 45),
      simulatedNumbers: uniqueRandomNumbers(5, 1, 45),
      totalPrizePool: "0",
      fiveMatchPool: "0",
      fourMatchPool: "0",
      threeMatchPool: "0",
      jackpotCarryIn: carry.toFixed(2),
      jackpotCarryOut: "0",
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  return created;
}

export async function computePrizePoolForDraw(drawId: string) {
  const [activeSubscribers] = await db
    .select({ count: count() })
    .from(userSubscription)
    .where(eq(userSubscription.status, "active"));

  const activeCount = activeSubscribers?.count ?? 0;

  const [avgPaid] = await db
    .select({ value: sql<string>`coalesce(avg(${subscriptionPayment.amount}), 0)::text` })
    .from(subscriptionPayment)
    .where(eq(subscriptionPayment.status, "paid"));

  const base = Number(avgPaid?.value ?? "0");
  const totalPool = Math.max(0, activeCount * (base || 25) * 0.5);

  const [draw] = await db
    .update(monthlyDraw)
    .set({
      totalPrizePool: totalPool.toFixed(2),
      fiveMatchPool: (totalPool * 0.4).toFixed(2),
      fourMatchPool: (totalPool * 0.35).toFixed(2),
      threeMatchPool: (totalPool * 0.25).toFixed(2),
      updatedAt: new Date(),
    })
    .where(eq(monthlyDraw.id, drawId))
    .returning();

  return draw;
}

export async function buildDrawEntriesFromLatestScores(drawId: string) {
  const activeUsers = await db.query.userSubscription.findMany({
    where: eq(userSubscription.status, "active"),
    columns: {
      userId: true,
    },
  });

  for (const subscriber of activeUsers) {
    const scores = await db.query.stablefordScore.findMany({
      where: eq(stablefordScore.userId, subscriber.userId),
      orderBy: [desc(stablefordScore.playedAt), desc(stablefordScore.createdAt)],
      limit: 5,
    });

    if (scores.length < 5) continue;

    const numbers = scores
      .map((entry) => scoreToDrawNumber(entry.score))
      .sort((a, b) => a - b)
      .slice(0, 5);

    await db
      .insert(drawEntry)
      .values({
        id: crypto.randomUUID(),
        drawId,
        userId: subscriber.userId,
        numbers,
        source: "latest_scores",
        createdAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [drawEntry.drawId, drawEntry.userId],
        set: {
          numbers,
          source: "latest_scores",
          createdAt: new Date(),
        },
      });
  }
}

export async function simulateDraw(drawId: string, logic: "random" | "algorithmic") {
  const draw = await db.query.monthlyDraw.findFirst({
    where: eq(monthlyDraw.id, drawId),
  });

  if (!draw) {
    throw new AppError("Draw not found", 404, "DRAW_NOT_FOUND");
  }

  let simulatedNumbers = uniqueRandomNumbers(5, 1, 45);

  if (logic === "algorithmic") {
    const frequencies = await db
      .select({
        score: stablefordScore.score,
        c: sql<number>`count(*)::int`,
      })
      .from(stablefordScore)
      .groupBy(stablefordScore.score)
      .orderBy(desc(sql`count(*)`))
      .limit(10);

    const weighted = frequencies.map((f) => scoreToDrawNumber(f.score));
    while (weighted.length < 5) {
      weighted.push(randomInt(1, 45));
    }
    simulatedNumbers = [...new Set(weighted)].slice(0, 5).sort((a, b) => a - b);
  }

  const [updated] = await db
    .update(monthlyDraw)
    .set({
      logic,
      simulatedNumbers,
      status: "simulated",
      updatedAt: new Date(),
    })
    .where(eq(monthlyDraw.id, drawId))
    .returning();

  return updated;
}

export async function publishDraw(drawId: string) {
  const draw = await db.query.monthlyDraw.findFirst({
    where: eq(monthlyDraw.id, drawId),
  });

  if (!draw) {
    throw new AppError("Draw not found", 404, "DRAW_NOT_FOUND");
  }

  const finalNumbers = draw.simulatedNumbers ?? draw.numbers;

  const entries = await db.query.drawEntry.findMany({
    where: eq(drawEntry.drawId, draw.id),
  });

  await db.delete(drawWinner).where(eq(drawWinner.drawId, draw.id));

  const winnersByTier = new Map<number, typeof entries>();
  winnersByTier.set(5, []);
  winnersByTier.set(4, []);
  winnersByTier.set(3, []);

  for (const entry of entries) {
    const tier = matchCount(entry.numbers, finalNumbers);
    if (tier >= 3) {
      winnersByTier.get(tier)!.push(entry);
    }
  }

  const fivePool = Number(draw.fiveMatchPool) + Number(draw.jackpotCarryIn);
  const fourPool = Number(draw.fourMatchPool);
  const threePool = Number(draw.threeMatchPool);

  const fiveWinners = winnersByTier.get(5)!;
  const fourWinners = winnersByTier.get(4)!;
  const threeWinners = winnersByTier.get(3)!;

  const fivePayout = fiveWinners.length ? fivePool / fiveWinners.length : 0;
  const fourPayout = fourWinners.length ? fourPool / fourWinners.length : 0;
  const threePayout = threeWinners.length ? threePool / threeWinners.length : 0;

  const winnerRows = [
    ...fiveWinners.map((entry) => ({ entry, matchCount: 5, payout: fivePayout })),
    ...fourWinners.map((entry) => ({ entry, matchCount: 4, payout: fourPayout })),
    ...threeWinners.map((entry) => ({ entry, matchCount: 3, payout: threePayout })),
  ];

  if (winnerRows.length) {
    const values: (typeof drawWinner.$inferInsert)[] = winnerRows.map((row) => ({
      id: crypto.randomUUID(),
      drawId: draw.id,
      userId: row.entry.userId,
      entryId: row.entry.id,
      matchCount: row.matchCount,
      payoutAmount: row.payout.toFixed(2),
      proofStatus: "not_submitted",
      payoutStatus: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    await db.insert(drawWinner).values(values);
  }

  const [updated] = await db
    .update(monthlyDraw)
    .set({
      numbers: finalNumbers,
      status: "published",
      publishedAt: new Date(),
      jackpotCarryOut: fiveWinners.length ? "0.00" : fivePool.toFixed(2),
      updatedAt: new Date(),
    })
    .where(eq(monthlyDraw.id, draw.id))
    .returning();

  return updated;
}

export async function listDraws(limit = 12) {
  return db.query.monthlyDraw.findMany({
    orderBy: [desc(monthlyDraw.monthKey)],
    limit,
  });
}

export async function getDrawByMonth(monthKey: string) {
  return db.query.monthlyDraw.findFirst({
    where: eq(monthlyDraw.monthKey, monthKey),
    with: {
      entries: true,
      winners: {
        with: {
          user: {
            columns: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });
}

export async function verifyWinnerProof(input: {
  winnerId: string;
  adminId: string;
  approve: boolean;
  notes?: string;
}) {
  const [updated] = await db
    .update(drawWinner)
    .set({
      proofStatus: input.approve ? "approved" : "rejected",
      verifiedBy: input.adminId,
      verificationNotes: input.notes ?? null,
      updatedAt: new Date(),
    })
    .where(eq(drawWinner.id, input.winnerId))
    .returning();

  if (!updated) {
    throw new AppError("Winner not found", 404, "WINNER_NOT_FOUND");
  }

  return updated;
}

export async function markWinnerPayout(winnerId: string) {
  const [updated] = await db
    .update(drawWinner)
    .set({
      payoutStatus: "paid",
      payoutMarkedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(drawWinner.id, winnerId))
    .returning();

  if (!updated) {
    throw new AppError("Winner not found", 404, "WINNER_NOT_FOUND");
  }

  return updated;
}

export async function submitWinnerProof(input: {
  userId: string;
  winnerId: string;
  proofImageData: string;
}) {
  const [updated] = await db
    .update(drawWinner)
    .set({
      proofImageData: input.proofImageData,
      proofStatus: "pending",
      proofSubmittedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(drawWinner.id, input.winnerId), eq(drawWinner.userId, input.userId)))
    .returning();

  if (!updated) {
    throw new AppError("Winner not found", 404, "WINNER_NOT_FOUND");
  }

  return updated;
}

export async function listWinners(filters?: {
  status?: "pending" | "approved" | "rejected";
  payout?: "pending" | "paid";
}) {
  return db.query.drawWinner.findMany({
    where: and(
      filters?.status ? eq(drawWinner.proofStatus, filters.status) : undefined,
      filters?.payout ? eq(drawWinner.payoutStatus, filters.payout) : undefined,
    ),
    with: {
      user: {
        columns: {
          id: true,
          name: true,
          email: true,
        },
      },
      draw: {
        columns: {
          id: true,
          monthKey: true,
          status: true,
        },
      },
    },
    orderBy: [desc(drawWinner.createdAt)],
  });
}

export async function listWinnersForUser(userId: string, limit = 20) {
  return db.query.drawWinner.findMany({
    where: eq(drawWinner.userId, userId),
    with: {
      draw: {
        columns: {
          id: true,
          monthKey: true,
          status: true,
        },
      },
    },
    orderBy: [desc(drawWinner.createdAt)],
    limit,
  });
}

export async function getUserDrawParticipationSummary(userId: string) {
  const [entries, wins, pendingProof, pendingPayout, paidOut] = await Promise.all([
    db
      .select({ count: count() })
      .from(drawEntry)
      .where(eq(drawEntry.userId, userId)),
    db
      .select({ count: count() })
      .from(drawWinner)
      .where(eq(drawWinner.userId, userId)),
    db
      .select({ count: count() })
      .from(drawWinner)
      .where(and(eq(drawWinner.userId, userId), eq(drawWinner.proofStatus, "pending"))),
    db
      .select({ count: count() })
      .from(drawWinner)
      .where(and(eq(drawWinner.userId, userId), eq(drawWinner.proofStatus, "approved"), eq(drawWinner.payoutStatus, "pending"))),
    db
      .select({ amount: sql<string>`coalesce(sum(${drawWinner.payoutAmount}), 0)::text` })
      .from(drawWinner)
      .where(and(eq(drawWinner.userId, userId), eq(drawWinner.payoutStatus, "paid"))),
  ]);

  return {
    entries: entries[0]?.count ?? 0,
    wins: wins[0]?.count ?? 0,
    pendingProof: pendingProof[0]?.count ?? 0,
    pendingPayout: pendingPayout[0]?.count ?? 0,
    paidOut: Number(paidOut[0]?.amount ?? "0"),
  };
}

export async function computeDrawStats() {
  const [draws] = await db
    .select({ count: count() })
    .from(monthlyDraw)
    .where(eq(monthlyDraw.status, "published"));

  const [winners] = await db
    .select({ count: count() })
    .from(drawWinner);

  const [paidOut] = await db
    .select({ amount: sql<string>`coalesce(sum(${drawWinner.payoutAmount}), 0)::text` })
    .from(drawWinner)
    .where(eq(drawWinner.payoutStatus, "paid"));

  return {
    publishedDraws: draws?.count ?? 0,
    winners: winners?.count ?? 0,
    paidOut: Number(paidOut?.amount ?? "0"),
  };
}
