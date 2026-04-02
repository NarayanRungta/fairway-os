import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { courseHole, golfCourse, leaderboardEntry, teeTime } from "@/db/schema";
import { AppError } from "@/server/errors";

export type ListCourseFilters = {
  search?: string;
};

export type TeeTimeFilters = {
  courseId?: string;
  from?: Date;
  to?: Date;
  limit?: number;
};

export async function listCoursesWithStats(filters: ListCourseFilters = {}) {
  const courses = await db.query.golfCourse.findMany({
    where: filters.search ? ilike(golfCourse.name, `%${filters.search}%`) : undefined,
    orderBy: [asc(golfCourse.name)],
  });

  const statRows = await db
    .select({
      courseId: teeTime.courseId,
      upcomingTeeTimes: sql<number>`count(*)::int`,
      minPrice: sql<string | null>`min(${teeTime.price})`,
    })
    .from(teeTime)
    .where(and(gte(teeTime.startsAt, new Date()), inArray(teeTime.status, ["open", "limited"])))
    .groupBy(teeTime.courseId);

  const statsByCourse = new Map(statRows.map((row) => [row.courseId, row]));

  return courses.map((course) => {
    const stats = statsByCourse.get(course.id);
    return {
      ...course,
      upcomingTeeTimes: stats?.upcomingTeeTimes ?? 0,
      minPrice: stats?.minPrice ? Number(stats.minPrice) : null,
    };
  });
}

export async function getCourseBySlug(slug: string) {
  const course = await db.query.golfCourse.findFirst({
    where: eq(golfCourse.slug, slug),
    with: {
      holes: {
        orderBy: [asc(courseHole.holeNumber)],
      },
      teeTimes: {
        where: and(gte(teeTime.startsAt, new Date()), inArray(teeTime.status, ["open", "limited"])),
        orderBy: [asc(teeTime.startsAt)],
        limit: 36,
      },
    },
  });

  if (!course) return null;

  const leaderboard = await db.query.leaderboardEntry.findMany({
    where: eq(leaderboardEntry.courseId, course.id),
    with: {
      user: {
        columns: {
          id: true,
          name: true,
          handicap: true,
        },
      },
    },
    orderBy: [
      asc(leaderboardEntry.scoreToPar),
      asc(leaderboardEntry.totalStrokes),
      desc(leaderboardEntry.playedAt),
    ],
    limit: 20,
  });

  return {
    ...course,
    leaderboard,
  };
}

export async function listPublicTeeTimes(filters: TeeTimeFilters = {}) {
  const from = filters.from ?? new Date();
  const to = filters.to ?? new Date(Date.now() + 1000 * 60 * 60 * 24 * 14);

  return db.query.teeTime.findMany({
    where: and(
      gte(teeTime.startsAt, from),
      lte(teeTime.startsAt, to),
      inArray(teeTime.status, ["open", "limited"]),
      filters.courseId ? eq(teeTime.courseId, filters.courseId) : undefined,
    ),
    with: {
      course: true,
    },
    orderBy: [asc(teeTime.startsAt)],
    limit: filters.limit ?? 40,
  });
}

export async function createTeeTime(input: {
  courseId: string;
  startsAt: Date;
  price: number;
  slots: number;
  source: "public" | "pro_shop";
}) {
  const course = await db.query.golfCourse.findFirst({
    where: eq(golfCourse.id, input.courseId),
    columns: { id: true },
  });

  if (!course) {
    throw new AppError("Course not found", 404, "COURSE_NOT_FOUND");
  }

  const [created] = await db
    .insert(teeTime)
    .values({
      id: crypto.randomUUID(),
      courseId: input.courseId,
      startsAt: input.startsAt,
      price: input.price.toFixed(2),
      slots: input.slots,
      bookedSlots: 0,
      status: "open",
      source: input.source,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  return created;
}

export async function getLeaderboardBySlug(slug: string, limit = 30) {
  const course = await db.query.golfCourse.findFirst({
    where: eq(golfCourse.slug, slug),
    columns: {
      id: true,
      slug: true,
      name: true,
      city: true,
      state: true,
      par: true,
    },
  });

  if (!course) return null;

  const entries = await db.query.leaderboardEntry.findMany({
    where: eq(leaderboardEntry.courseId, course.id),
    with: {
      user: {
        columns: {
          id: true,
          name: true,
          handicap: true,
        },
      },
    },
    orderBy: [
      asc(leaderboardEntry.scoreToPar),
      asc(leaderboardEntry.totalStrokes),
      asc(leaderboardEntry.totalPutts),
      desc(leaderboardEntry.playedAt),
    ],
    limit,
  });

  return {
    course,
    entries,
  };
}
