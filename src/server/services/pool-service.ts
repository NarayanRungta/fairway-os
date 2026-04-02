import { asc, count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  golfCourse,
  user,
  weeklyPool,
  weeklyPoolParticipant,
  weeklyPoolPick,
} from "@/db/schema";
import { AppError } from "@/server/errors";

export async function getLiveWeeklyPool(slug?: string) {
  const pool = slug
    ? await db.query.weeklyPool.findFirst({
        where: eq(weeklyPool.slug, slug),
      })
    : await db.query.weeklyPool.findFirst({
        where: eq(weeklyPool.status, "live"),
        orderBy: [desc(weeklyPool.startsAt)],
      });

  if (!pool) return null;

  const participants = await db.query.weeklyPoolParticipant.findMany({
    where: eq(weeklyPoolParticipant.poolId, pool.id),
    with: {
      user: {
        columns: {
          id: true,
          name: true,
          handicap: true,
        },
      },
      picks: {
        with: {
          course: {
            columns: {
              id: true,
              name: true,
              city: true,
              state: true,
            },
          },
        },
        orderBy: [asc(weeklyPoolPick.teeTimeAt)],
      },
    },
    orderBy: [asc(weeklyPoolParticipant.rank), asc(weeklyPoolParticipant.totalScoreToPar)],
  });

  return {
    pool,
    participants,
  };
}

export async function getPoolAdminOverview() {
  const [liveCount] = await db
    .select({ count: count() })
    .from(weeklyPool)
    .where(eq(weeklyPool.status, "live"));

  const [scheduledCount] = await db
    .select({ count: count() })
    .from(weeklyPool)
    .where(eq(weeklyPool.status, "scheduled"));

  const [totalParticipants] = await db
    .select({ count: count() })
    .from(weeklyPoolParticipant);

  const [activePicks] = await db
    .select({ count: count() })
    .from(weeklyPoolPick)
    .where(eq(weeklyPoolPick.status, "active"));

  return {
    livePools: liveCount?.count ?? 0,
    scheduledPools: scheduledCount?.count ?? 0,
    participants: totalParticipants?.count ?? 0,
    activePicks: activePicks?.count ?? 0,
  };
}

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export async function simulatePoolTick(poolId: string) {
  return db.transaction(async (tx) => {
    const pool = await tx.query.weeklyPool.findFirst({
      where: eq(weeklyPool.id, poolId),
      columns: { id: true, status: true, totalPot: true },
    });

    if (!pool) {
      throw new AppError("Pool not found", 404, "POOL_NOT_FOUND");
    }

    if (pool.status !== "live") {
      throw new AppError("Pool is not live", 409, "POOL_NOT_LIVE");
    }

    const participants = await tx.query.weeklyPoolParticipant.findMany({
      where: eq(weeklyPoolParticipant.poolId, pool.id),
      with: {
        picks: true,
      },
    });

    for (const participant of participants) {
      let participantScore = 0;
      let participantStrokes = 0;

      for (const pick of participant.picks) {
        const nextThru = Math.min(18, pick.thruHoles + randomInt(1, 3));
        const scoreDelta = randomInt(-1, 2);
        const nextScore = pick.liveScoreToPar + scoreDelta;

        const nextStatus = nextThru >= 18 ? "finished" : nextThru >= 9 ? "active" : "pending";

        participantScore += nextScore;
        participantStrokes += 72 + nextScore;

        await tx
          .update(weeklyPoolPick)
          .set({
            thruHoles: nextThru,
            liveScoreToPar: nextScore,
            status: nextStatus,
            updatedAt: new Date(),
          })
          .where(eq(weeklyPoolPick.id, pick.id));
      }

      await tx
        .update(weeklyPoolParticipant)
        .set({
          totalScoreToPar: participantScore,
          totalStrokes: participantStrokes,
          updatedAt: new Date(),
        })
        .where(eq(weeklyPoolParticipant.id, participant.id));
    }

    const reranked = await tx.query.weeklyPoolParticipant.findMany({
      where: eq(weeklyPoolParticipant.poolId, pool.id),
      orderBy: [asc(weeklyPoolParticipant.totalScoreToPar), asc(weeklyPoolParticipant.totalStrokes)],
    });

    const pot = Number(pool.totalPot);
    const payouts = [0.5, 0.3, 0.2];

    for (let i = 0; i < reranked.length; i += 1) {
      const row = reranked[i];
      const earning = i < payouts.length ? (pot * payouts[i]).toFixed(2) : "0.00";

      await tx
        .update(weeklyPoolParticipant)
        .set({
          rank: i + 1,
          earnings: earning,
          updatedAt: new Date(),
        })
        .where(eq(weeklyPoolParticipant.id, row.id));
    }

    await tx
      .update(weeklyPool)
      .set({
        updatedAt: new Date(),
      })
      .where(eq(weeklyPool.id, pool.id));

    return true;
  });
}

export async function ensureDefaultPool() {
  const existing = await db.query.weeklyPool.findFirst({
    where: eq(weeklyPool.slug, "weekly-skins-showcase"),
  });

  if (existing) return existing.id;

  const [created] = await db
    .insert(weeklyPool)
    .values({
      id: crypto.randomUUID(),
      slug: "weekly-skins-showcase",
      title: "Weekly Skins Showcase",
      weekLabel: "Week 14",
      startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
      endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 5),
      entryFee: "25.00",
      status: "live",
      totalPot: "500.00",
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning({ id: weeklyPool.id });

  return created.id;
}

export async function seedPoolParticipantsIfEmpty(poolId: string) {
  const existing = await db.query.weeklyPoolParticipant.findFirst({
    where: eq(weeklyPoolParticipant.poolId, poolId),
    columns: { id: true },
  });

  if (existing) {
    return;
  }

  const [players, courses] = await Promise.all([
    db.query.user.findMany({
      columns: {
        id: true,
      },
      orderBy: [asc(user.createdAt)],
      limit: 12,
    }),
    db.query.golfCourse.findMany({
      columns: {
        id: true,
        name: true,
      },
      orderBy: [asc(golfCourse.name)],
    }),
  ]);

  if (!players.length || !courses.length) {
    return;
  }

  const now = Date.now();
  const stake = 25;

  for (let i = 0; i < players.length; i += 1) {
    const p = players[i];
    const participantId = crypto.randomUUID();

    await db.insert(weeklyPoolParticipant).values({
      id: participantId,
      poolId,
      userId: p.id,
      totalScoreToPar: randomInt(-4, 8),
      totalStrokes: randomInt(68, 86),
      rank: i + 1,
      earnings: "0.00",
      isLocked: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    for (let j = 0; j < Math.min(2, courses.length); j += 1) {
      const course = courses[(i + j) % courses.length];
      await db.insert(weeklyPoolPick).values({
        id: crypto.randomUUID(),
        participantId,
        courseId: course.id,
        pickLabel: j === 0 ? "Captain Pick" : "Flex Pick",
        teeTimeAt: new Date(now + (i + j + 1) * 1000 * 60 * 60),
        liveScoreToPar: 0,
        thruHoles: 0,
        status: "pending",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
  }

  await db
    .update(weeklyPool)
    .set({
      totalPot: String((players.length * stake).toFixed(2)),
      updatedAt: new Date(),
    })
    .where(eq(weeklyPool.id, poolId));
}

export async function listRecentPools(limit = 10) {
  return db.query.weeklyPool.findMany({
    orderBy: [desc(weeklyPool.startsAt)],
    limit,
  });
}

export async function adminSetPoolStatus(poolId: string, status: "scheduled" | "live" | "closed") {
  const [updated] = await db
    .update(weeklyPool)
    .set({
      status,
      updatedAt: new Date(),
    })
    .where(eq(weeklyPool.id, poolId))
    .returning();

  if (!updated) {
    throw new AppError("Pool not found", 404, "POOL_NOT_FOUND");
  }

  return updated;
}

export async function getTopPoolMovers(poolId: string) {
  const rows = await db.query.weeklyPoolParticipant.findMany({
    where: eq(weeklyPoolParticipant.poolId, poolId),
    with: {
      user: {
        columns: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: [asc(weeklyPoolParticipant.rank)],
    limit: 8,
  });

  return rows.map((row) => ({
    participantId: row.id,
    score: row.totalScoreToPar,
    rank: row.rank,
    name: row.user.name,
  }));
}
