import { asc, desc, eq, gte, ilike, inArray, lte } from "drizzle-orm";
import { db } from "@/db";
import {
  courseHole,
  golfCourse,
  leaderboardEntry,
  teeTime,
} from "@/db/schema";

export type TeeTimeSearchParams = {
  courseId?: string;
  from?: Date;
  to?: Date;
  limit?: number;
};

export async function getFeaturedCourses(limit = 3) {
  return db.query.golfCourse.findMany({
    orderBy: [asc(golfCourse.name)],
    limit,
  });
}

export async function getCourses(search?: string) {
  if (!search) {
    return db.query.golfCourse.findMany({
      orderBy: [asc(golfCourse.name)],
    });
  }

  return db.query.golfCourse.findMany({
    where: ilike(golfCourse.name, `%${search}%`),
    orderBy: [asc(golfCourse.name)],
  });
}

export async function getCourseBySlug(slug: string) {
  return db.query.golfCourse.findFirst({
    where: eq(golfCourse.slug, slug),
    with: {
      holes: {
        orderBy: [asc(courseHole.holeNumber)],
      },
      teeTimes: {
        where: gte(teeTime.startsAt, new Date()),
        orderBy: [asc(teeTime.startsAt)],
        limit: 24,
      },
    },
  });
}

export async function getUpcomingTeeTimes(params: TeeTimeSearchParams) {
  const from = params.from ?? new Date();
  const to = params.to ?? new Date(Date.now() + 1000 * 60 * 60 * 24 * 14);

  return db.query.teeTime.findMany({
    where: (table, { and, eq }) =>
      and(
        eq(table.status, "open"),
        gte(table.startsAt, from),
        lte(table.startsAt, to),
        params.courseId ? eq(table.courseId, params.courseId) : undefined,
      ),
    with: {
      course: true,
      bookings: true,
    },
    orderBy: [asc(teeTime.startsAt)],
    limit: params.limit ?? 40,
  });
}

export async function getCourseIdsBySlugs(slugs: string[]) {
  if (!slugs.length) return [];
  const rows = await db
    .select({ id: golfCourse.id, slug: golfCourse.slug })
    .from(golfCourse)
    .where(inArray(golfCourse.slug, slugs));
  return rows;
}

export async function getLeaderboard(courseId: string, limit = 20) {
  return db.query.leaderboardEntry.findMany({
    where: eq(leaderboardEntry.courseId, courseId),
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
    limit,
  });
}
