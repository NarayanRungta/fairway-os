import "server-only";
import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  golfCourse,
  leaderboardEntry,
  scorecard,
  teeBooking,
  teeTime,
  user,
} from "@/db/schema";
import { AppError } from "@/server/errors";

type CreateBookingInput = {
  userId: string;
  teeTimeId: string;
  players: number;
  notes?: string;
};

export async function createBooking(input: CreateBookingInput) {
  if (input.players < 1 || input.players > 4) {
    throw new AppError("Players must be between 1 and 4", 400, "INVALID_PLAYERS");
  }

  return db.transaction(async (tx) => {
    const teeTimeRow = await tx.query.teeTime.findFirst({
      where: eq(teeTime.id, input.teeTimeId),
      columns: {
        id: true,
        slots: true,
        bookedSlots: true,
        startsAt: true,
        status: true,
      },
    });

    if (!teeTimeRow) {
      throw new AppError("Tee time not found", 404, "TEE_TIME_NOT_FOUND");
    }

    if (teeTimeRow.status === "closed") {
      throw new AppError("Tee time is closed", 409, "TEE_TIME_CLOSED");
    }

    if (teeTimeRow.startsAt.getTime() <= Date.now()) {
      throw new AppError("Cannot book a tee time in the past", 409, "TEE_TIME_PAST");
    }

    if (teeTimeRow.bookedSlots + input.players > teeTimeRow.slots) {
      throw new AppError("Not enough available slots", 409, "NO_AVAILABILITY");
    }

    const [createdBooking] = await tx
      .insert(teeBooking)
      .values({
        id: crypto.randomUUID(),
        teeTimeId: input.teeTimeId,
        userId: input.userId,
        players: input.players,
        status: "confirmed",
        notes: input.notes?.trim() || null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    const nextBooked = teeTimeRow.bookedSlots + input.players;
    const nextStatus = nextBooked >= teeTimeRow.slots ? "full" : nextBooked >= teeTimeRow.slots - 1 ? "limited" : "open";

    await tx
      .update(teeTime)
      .set({
        bookedSlots: nextBooked,
        status: nextStatus,
        updatedAt: new Date(),
      })
      .where(eq(teeTime.id, input.teeTimeId));

    return createdBooking;
  });
}

export async function cancelBooking(userId: string, bookingId: string) {
  return db.transaction(async (tx) => {
    const booking = await tx.query.teeBooking.findFirst({
      where: and(eq(teeBooking.id, bookingId), eq(teeBooking.userId, userId)),
    });

    if (!booking) {
      throw new AppError("Booking not found", 404, "BOOKING_NOT_FOUND");
    }

    if (booking.status === "cancelled") {
      return booking;
    }

    await tx
      .update(teeBooking)
      .set({
        status: "cancelled",
        updatedAt: new Date(),
      })
      .where(eq(teeBooking.id, bookingId));

    const tee = await tx.query.teeTime.findFirst({
      where: eq(teeTime.id, booking.teeTimeId),
      columns: { id: true, slots: true, bookedSlots: true },
    });

    if (tee) {
      const nextBooked = Math.max(0, tee.bookedSlots - booking.players);
      const nextStatus = nextBooked === tee.slots ? "full" : nextBooked >= tee.slots - 1 ? "limited" : "open";

      await tx
        .update(teeTime)
        .set({
          bookedSlots: nextBooked,
          status: nextStatus,
          updatedAt: new Date(),
        })
        .where(eq(teeTime.id, tee.id));
    }

    return {
      ...booking,
      status: "cancelled" as const,
    };
  });
}

export async function listBookingsForUser(userId: string) {
  return db.query.teeBooking.findMany({
    where: eq(teeBooking.userId, userId),
    with: {
      teeTime: {
        with: {
          course: true,
        },
      },
    },
    orderBy: [desc(teeBooking.createdAt)],
  });
}

type SubmitScorecardInput = {
  userId: string;
  bookingId?: string;
  courseId: string;
  playedAt: Date;
  totalStrokes: number;
  totalPutts: number;
  fairwaysHit: number;
  greensInRegulation: number;
  scoreToPar: number;
};

export async function submitScorecard(input: SubmitScorecardInput) {
  if (input.totalStrokes <= 0) {
    throw new AppError("Total strokes must be greater than zero", 400, "INVALID_STROKES");
  }

  if (input.totalPutts < 0 || input.fairwaysHit < 0 || input.greensInRegulation < 0) {
    throw new AppError("Score statistics must be non-negative", 400, "INVALID_STATS");
  }

  const course = await db.query.golfCourse.findFirst({
    where: eq(golfCourse.id, input.courseId),
    columns: { id: true, par: true },
  });

  if (!course) {
    throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  }

  const [createdScorecard] = await db
    .insert(scorecard)
    .values({
      id: crypto.randomUUID(),
      userId: input.userId,
      courseId: input.courseId,
      teeBookingId: input.bookingId ?? null,
      playedAt: input.playedAt,
      totalStrokes: input.totalStrokes,
      totalPutts: input.totalPutts,
      fairwaysHit: input.fairwaysHit,
      greensInRegulation: input.greensInRegulation,
      status: "submitted",
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  await db.insert(leaderboardEntry).values({
    id: crypto.randomUUID(),
    courseId: input.courseId,
    userId: input.userId,
    scorecardId: createdScorecard.id,
    playedAt: input.playedAt,
    scoreToPar: input.scoreToPar,
    totalStrokes: input.totalStrokes,
    totalPutts: input.totalPutts,
  });

  if (input.bookingId) {
    await db
      .update(teeBooking)
      .set({
        status: "completed",
        updatedAt: new Date(),
      })
      .where(and(eq(teeBooking.id, input.bookingId), eq(teeBooking.userId, input.userId)));
  }

  return createdScorecard;
}

export async function getDashboardSummary(userId: string) {
  const [upcomingCount] = await db
    .select({ count: count() })
    .from(teeBooking)
    .innerJoin(teeTime, eq(teeBooking.teeTimeId, teeTime.id))
    .where(and(eq(teeBooking.userId, userId), inArray(teeBooking.status, ["confirmed", "checked_in"]), sql`${teeTime.startsAt} >= now()`));

  const [totalRounds] = await db
    .select({ count: count() })
    .from(scorecard)
    .where(eq(scorecard.userId, userId));

  const [avgScoreToPar] = await db
    .select({ value: sql<string | null>`avg(${leaderboardEntry.scoreToPar})::text` })
    .from(leaderboardEntry)
    .where(eq(leaderboardEntry.userId, userId));

  const bestRound = await db.query.leaderboardEntry.findFirst({
    where: eq(leaderboardEntry.userId, userId),
    orderBy: [asc(leaderboardEntry.scoreToPar), asc(leaderboardEntry.totalStrokes)],
  });

  return {
    upcomingBookings: upcomingCount?.count ?? 0,
    totalRounds: totalRounds?.count ?? 0,
    averageScoreToPar: avgScoreToPar?.value ? Number(avgScoreToPar.value) : null,
    bestRoundScoreToPar: bestRound?.scoreToPar ?? null,
  };
}

export async function listTopPlayers(limit = 8) {
  const rows = await db
    .select({
      userId: leaderboardEntry.userId,
      rounds: sql<number>`count(*)::int`,
      avgScoreToPar: sql<string>`avg(${leaderboardEntry.scoreToPar})::text`,
      bestScoreToPar: sql<number>`min(${leaderboardEntry.scoreToPar})::int`,
    })
    .from(leaderboardEntry)
    .groupBy(leaderboardEntry.userId)
    .orderBy(sql`avg(${leaderboardEntry.scoreToPar}) asc`, sql`count(*) desc`)
    .limit(limit);

  if (!rows.length) return [];

  const players = await db.query.user.findMany({
    where: inArray(
      user.id,
      rows.map((row) => row.userId),
    ),
    columns: {
      id: true,
      name: true,
      handicap: true,
      homeCourseId: true,
    },
    with: {
      homeCourse: {
        columns: {
          id: true,
          name: true,
          city: true,
          state: true,
        },
      },
    },
  });

  const playersById = new Map(players.map((item) => [item.id, item]));

  return rows
    .map((row) => {
      const player = playersById.get(row.userId);
      if (!player) return null;

      return {
        player,
        rounds: row.rounds,
        avgScoreToPar: Number(row.avgScoreToPar),
        bestScoreToPar: row.bestScoreToPar,
      };
    })
    .filter((value): value is NonNullable<typeof value> => Boolean(value));
}
