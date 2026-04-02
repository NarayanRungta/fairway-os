import "dotenv/config";
import { and, asc, eq, inArray, lte, sql } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db } from "../src/db";
import {
  account,
  charity,
  charityContribution,
  charityEvent,
  courseHole,
  drawEntry,
  drawWinner,
  golfCourse,
  independentDonation,
  leaderboardEntry,
  monthlyDraw,
  playerMembership,
  scorecard,
  stablefordScore,
  subscriptionPayment,
  subscriptionPlan,
  teeBooking,
  teeTime,
  user,
  userSubscription,
} from "../src/db/schema";
import { ensureDefaultPool, seedPoolParticipantsIfEmpty } from "../src/server/services/pool-service";
import {
  buildDrawEntriesFromLatestScores,
  computePrizePoolForDraw,
  ensureCurrentDraw,
  publishDraw,
  simulateDraw,
} from "../src/server/services/draw-service";
import { ensureDefaultPlans } from "../src/server/services/subscription-service";

type SeedCourse = {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  country: string;
  heroImage: string;
  description: string;
  par: number;
  yardage: number;
  slope: number;
  rating: number;
  walkable: boolean;
  hasDrivingRange: boolean;
  teePrices: [number, number, number, number];
};

type SeedPlayer = {
  id: string;
  name: string;
  email: string;
  role: "player" | "admin";
  handicap: string;
  homeCourseId: string;
};

const seedPassword = process.env.DEFAULT_SEED_PASSWORD ?? "DemoPass123!";

const courses: SeedCourse[] = [
  {
    id: "course_whispering_pines",
    slug: "whispering-pines",
    name: "Whispering Pines Golf Club",
    city: "Aiken",
    state: "SC",
    country: "USA",
    heroImage:
      "https://images.pexels.com/photos/1325735/pexels-photo-1325735.jpeg?auto=compress&cs=tinysrgb&w=1600",
    description:
      "Classic rolling fairways framed by longleaf pines, built for shotmakers and sunrise walkers.",
    par: 72,
    yardage: 7035,
    slope: 134,
    rating: 74.1,
    walkable: true,
    hasDrivingRange: true,
    teePrices: [95, 105, 125, 115],
  },
  {
    id: "course_harbor_links",
    slug: "harbor-links",
    name: "Harbor Links",
    city: "Charleston",
    state: "SC",
    country: "USA",
    heroImage:
      "https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?auto=compress&cs=tinysrgb&w=1600",
    description:
      "Wind-shaped dunes and tidal marsh carry lines that reward disciplined iron play.",
    par: 71,
    yardage: 6882,
    slope: 136,
    rating: 73.5,
    walkable: false,
    hasDrivingRange: true,
    teePrices: [110, 120, 145, 130],
  },
  {
    id: "course_highland_trace",
    slug: "highland-trace",
    name: "Highland Trace",
    city: "Asheville",
    state: "NC",
    country: "USA",
    heroImage:
      "https://images.pexels.com/photos/114972/pexels-photo-114972.jpeg?auto=compress&cs=tinysrgb&w=1600",
    description:
      "Mountain corridors with dramatic elevation shifts, bentgrass greens, and a strategic back nine.",
    par: 72,
    yardage: 6940,
    slope: 132,
    rating: 73.7,
    walkable: true,
    hasDrivingRange: false,
    teePrices: [88, 99, 118, 105],
  },
];

const players: SeedPlayer[] = [
  {
    id: "user_admin",
    name: "Maya Collins",
    email: "admin@fairwayos.app",
    role: "admin",
    handicap: "3.2",
    homeCourseId: "course_whispering_pines",
  },
  {
    id: "user_noah",
    name: "Noah Peterson",
    email: "noah@fairwayos.app",
    role: "player",
    handicap: "8.9",
    homeCourseId: "course_harbor_links",
  },
  {
    id: "user_ava",
    name: "Ava Ramirez",
    email: "ava@fairwayos.app",
    role: "player",
    handicap: "11.7",
    homeCourseId: "course_highland_trace",
  },
  {
    id: "user_liam",
    name: "Liam Foster",
    email: "liam@fairwayos.app",
    role: "player",
    handicap: "5.4",
    homeCourseId: "course_whispering_pines",
  },
];

function buildHoleBlueprint(par: number, yardage: number) {
  const pars = [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 5, 3, 4, 4, 5, 3, 4, 4];
  const totalPar = pars.reduce((a, b) => a + b, 0);
  const adjust = par - totalPar;
  if (adjust !== 0) {
    pars[pars.length - 1] += adjust;
  }

  const base = Math.floor(yardage / 18);
  const yards = pars.map((value, index) => {
    if (value === 3) return Math.max(145, base - 35 + (index % 3) * 12);
    if (value === 5) return Math.max(485, base + 80 + (index % 4) * 18);
    return Math.max(325, base + (index % 5) * 10);
  });

  const delta = yardage - yards.reduce((a, b) => a + b, 0);
  yards[yards.length - 1] += delta;

  return pars.map((holePar, index) => ({
    holeNumber: index + 1,
    par: holePar,
    yardage: yards[index],
    handicapIndex: ((index * 2 + 9) % 18) + 1,
  }));
}

function upcomingTime(hoursAhead: number) {
  const date = new Date();
  date.setMinutes(0, 0, 0);
  date.setHours(date.getHours() + hoursAhead);
  return date;
}

async function seedCourses() {
  for (const course of courses) {
    await db
      .insert(golfCourse)
      .values({
        id: course.id,
        slug: course.slug,
        name: course.name,
        city: course.city,
        state: course.state,
        country: course.country,
        heroImage: course.heroImage,
        description: course.description,
        par: course.par,
        yardage: course.yardage,
        slope: course.slope,
        rating: Number(course.rating).toFixed(1),
        walkable: course.walkable,
        hasDrivingRange: course.hasDrivingRange,
      })
      .onConflictDoUpdate({
        target: golfCourse.id,
        set: {
          slug: course.slug,
          name: course.name,
          city: course.city,
          state: course.state,
          country: course.country,
          heroImage: course.heroImage,
          description: course.description,
          par: course.par,
          yardage: course.yardage,
          slope: course.slope,
          rating: Number(course.rating).toFixed(1),
          walkable: course.walkable,
          hasDrivingRange: course.hasDrivingRange,
          updatedAt: new Date(),
        },
      });

    const holeRows = buildHoleBlueprint(course.par, course.yardage).map((hole) => ({
      id: `${course.id}_hole_${hole.holeNumber}`,
      courseId: course.id,
      holeNumber: hole.holeNumber,
      par: hole.par,
      yardage: hole.yardage,
      handicapIndex: hole.handicapIndex,
    }));

    for (const hole of holeRows) {
      await db.insert(courseHole).values(hole).onConflictDoUpdate({
        target: [courseHole.courseId, courseHole.holeNumber],
        set: {
          par: hole.par,
          yardage: hole.yardage,
          handicapIndex: hole.handicapIndex,
        },
      });
    }

    const teeSlots = [
      { offset: 18, price: course.teePrices[0], status: "open" as const, source: "public" as const },
      { offset: 20, price: course.teePrices[1], status: "open" as const, source: "public" as const },
      { offset: 22, price: course.teePrices[2], status: "limited" as const, source: "pro_shop" as const },
      { offset: 24, price: course.teePrices[3], status: "open" as const, source: "public" as const },
    ];

    for (let i = 0; i < teeSlots.length; i += 1) {
      const slot = teeSlots[i];
      const startsAt = upcomingTime(slot.offset);
      await db
        .insert(teeTime)
        .values({
          id: `${course.id}_tee_${i + 1}`,
          courseId: course.id,
          startsAt,
          price: slot.price.toFixed(2),
          slots: 4,
          bookedSlots: i === 1 ? 2 : i === 2 ? 3 : 1,
          status: slot.status,
          source: slot.source,
        })
        .onConflictDoUpdate({
          target: teeTime.id,
          set: {
            startsAt,
            price: slot.price.toFixed(2),
            slots: 4,
            bookedSlots: i === 1 ? 2 : i === 2 ? 3 : 1,
            status: slot.status,
            source: slot.source,
            updatedAt: new Date(),
          },
        });
    }
  }
}

async function seedUsers() {
  const passwordHash = await hashPassword(seedPassword);

  for (const player of players) {
    await db
      .insert(user)
      .values({
        id: player.id,
        name: player.name,
        email: player.email,
        emailVerified: true,
        image: null,
        role: player.role,
        handicap: player.handicap,
        homeCourseId: player.homeCourseId,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: user.id,
        set: {
          name: player.name,
          email: player.email,
          role: player.role,
          handicap: player.handicap,
          homeCourseId: player.homeCourseId,
          updatedAt: new Date(),
        },
      });

    await db
      .insert(account)
      .values({
        id: `account_${player.id}`,
        accountId: player.id,
        providerId: "credential",
        userId: player.id,
        password: passwordHash,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: account.id,
        set: {
          password: passwordHash,
          updatedAt: new Date(),
        },
      });

    await db
      .insert(playerMembership)
      .values({
        id: `membership_${player.id}`,
        userId: player.id,
        courseId: player.homeCourseId,
        tier: player.role === "admin" ? "premium" : "member",
        isActive: true,
      })
      .onConflictDoUpdate({
        target: [playerMembership.userId, playerMembership.courseId],
        set: {
          tier: player.role === "admin" ? "premium" : "member",
          isActive: true,
        },
      });
  }
}

async function seedBusiness() {
  const charityRows = [
    {
      id: "charity_fairway_juniors",
      slug: "fairway-juniors",
      name: "Fairway Juniors Trust",
      shortDescription: "Youth golf scholarships and school coaching clinics.",
      description:
        "Fairway Juniors Trust funds coaching, equipment, and tournament travel for junior golfers from underserved communities.",
      imageUrl:
        "https://images.pexels.com/photos/6253324/pexels-photo-6253324.jpeg?auto=compress&cs=tinysrgb&w=1400",
      websiteUrl: "https://example.org/fairway-juniors",
      country: "IN",
      isFeatured: true,
    },
    {
      id: "charity_green_keepers",
      slug: "green-keepers-foundation",
      name: "Green Keepers Foundation",
      shortDescription: "Course sustainability and water conservation projects.",
      description:
        "Green Keepers Foundation supports turf science, drought management, and eco-friendly course operations across local clubs.",
      imageUrl:
        "https://images.pexels.com/photos/417173/pexels-photo-417173.jpeg?auto=compress&cs=tinysrgb&w=1400",
      websiteUrl: "https://example.org/green-keepers",
      country: "IN",
      isFeatured: false,
    },
    {
      id: "charity_open_futures",
      slug: "open-futures",
      name: "Open Futures",
      shortDescription: "Life skills and mentorship through community golf.",
      description:
        "Open Futures runs weekend mentorship programs where students learn confidence, teamwork, and focus through golf.",
      imageUrl:
        "https://images.pexels.com/photos/1439779/pexels-photo-1439779.jpeg?auto=compress&cs=tinysrgb&w=1400",
      websiteUrl: "https://example.org/open-futures",
      country: "IN",
      isFeatured: false,
    },
  ] as const;

  for (const row of charityRows) {
    await db
      .insert(charity)
      .values({
        ...row,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: charity.id,
        set: {
          slug: row.slug,
          name: row.name,
          shortDescription: row.shortDescription,
          description: row.description,
          imageUrl: row.imageUrl,
          websiteUrl: row.websiteUrl,
          country: row.country,
          isFeatured: row.isFeatured,
          updatedAt: new Date(),
        },
      });
  }

  const eventRows = [
    {
      id: "event_juniors_camp",
      charityId: "charity_fairway_juniors",
      title: "Junior Skills Camp",
      description: "Weekend fundamentals and rules training for young players.",
      location: "Bhubaneswar Golf Ground",
      eventDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
    },
    {
      id: "event_green_drive",
      charityId: "charity_green_keepers",
      title: "Course Water Audit Day",
      description: "Volunteer event to improve irrigation efficiency.",
      location: "KIIT Fairways",
      eventDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 21),
    },
  ] as const;

  for (const row of eventRows) {
    await db
      .insert(charityEvent)
      .values({
        ...row,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: charityEvent.id,
        set: {
          title: row.title,
          description: row.description,
          location: row.location,
          eventDate: row.eventDate,
          updatedAt: new Date(),
        },
      });
  }

  const plans = await ensureDefaultPlans();
  const monthlyPlan = plans.find((p) => p.slug === "monthly") ?? plans[0];

  if (!monthlyPlan) {
    throw new Error("No subscription plan available after ensureDefaultPlans");
  }

  const subscriberIds = players.filter((p) => p.role !== "admin").map((p) => p.id);

  for (const userId of subscriberIds) {
    const subId = `sub_${userId}`;
    const now = new Date();
    const renewsAt = new Date(now);
    renewsAt.setMonth(renewsAt.getMonth() + 1);

    await db
      .insert(userSubscription)
      .values({
        id: subId,
        userId,
        planId: monthlyPlan.id,
        charityId: "charity_fairway_juniors",
        charityPercent: 10,
        status: "active",
        provider: "internal",
        startedAt: now,
        renewsAt,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: userSubscription.id,
        set: {
          planId: monthlyPlan.id,
          charityId: "charity_fairway_juniors",
          charityPercent: 10,
          status: "active",
          renewsAt,
          updatedAt: now,
        },
      });

    const paymentId = `payment_${userId}`;
    await db
      .insert(subscriptionPayment)
      .values({
        id: paymentId,
        subscriptionId: subId,
        userId,
        amount: monthlyPlan.price,
        currency: "USD",
        status: "paid",
        paidAt: now,
        createdAt: now,
      })
      .onConflictDoUpdate({
        target: subscriptionPayment.id,
        set: {
          subscriptionId: subId,
          amount: monthlyPlan.price,
          status: "paid",
          paidAt: now,
        },
      });

    await db
      .insert(charityContribution)
      .values({
        id: `contrib_${userId}`,
        userId,
        charityId: "charity_fairway_juniors",
        subscriptionPaymentId: paymentId,
        amount: (Number(monthlyPlan.price) * 0.1).toFixed(2),
        source: "subscription",
        createdAt: now,
      })
      .onConflictDoUpdate({
        target: charityContribution.id,
        set: {
          amount: (Number(monthlyPlan.price) * 0.1).toFixed(2),
          createdAt: now,
        },
      });

    await db
      .insert(independentDonation)
      .values({
        id: `donation_${userId}`,
        userId,
        charityId: "charity_green_keepers",
        donorName: null,
        amount: "15.00",
        message: "Keep the greens thriving",
        status: "paid",
        createdAt: now,
      })
      .onConflictDoUpdate({
        target: independentDonation.id,
        set: {
          amount: "15.00",
          status: "paid",
          createdAt: now,
        },
      });

    for (let index = 0; index < 5; index += 1) {
      const playedAt = new Date(Date.now() - index * 1000 * 60 * 60 * 24 * 6);
      await db
        .insert(stablefordScore)
        .values({
          id: `${userId}_stableford_${index + 1}`,
          userId,
          score: 30 + ((index + userId.length) % 10),
          playedAt,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: stablefordScore.id,
          set: {
            score: 30 + ((index + userId.length) % 10),
            playedAt,
            updatedAt: new Date(),
          },
        });
    }
  }

  const monthKey = `${new Date().getUTCFullYear()}-${String(new Date().getUTCMonth() + 1).padStart(2, "0")}`;
  const draw = await ensureCurrentDraw(monthKey);
  await computePrizePoolForDraw(draw.id);
  await buildDrawEntriesFromLatestScores(draw.id);
  await simulateDraw(draw.id, "random");

  const firstEntry = await db.query.drawEntry.findFirst({
    where: eq(drawEntry.drawId, draw.id),
    orderBy: [asc(drawEntry.createdAt)],
    columns: {
      numbers: true,
    },
  });

  if (firstEntry) {
    await db
      .update(monthlyDraw)
      .set({
        simulatedNumbers: firstEntry.numbers,
        status: "simulated",
        updatedAt: new Date(),
      })
      .where(eq(monthlyDraw.id, draw.id));
  }

  const published = await publishDraw(draw.id);

  const approvedWinner = await db.query.drawWinner.findFirst({
    where: and(eq(drawWinner.drawId, published.id), eq(drawWinner.proofStatus, "not_submitted")),
    orderBy: [asc(drawWinner.createdAt)],
  });

  if (approvedWinner) {
    await db
      .update(drawWinner)
      .set({
        proofStatus: "approved",
        proofSubmittedAt: new Date(),
        payoutStatus: "pending",
        verifiedBy: "user_admin",
        verificationNotes: "Seeded approved winner",
        updatedAt: new Date(),
      })
      .where(eq(drawWinner.id, approvedWinner.id));
  }

  const pendingWinner = await db.query.drawWinner.findFirst({
    where: and(eq(drawWinner.drawId, published.id), eq(drawWinner.proofStatus, "not_submitted")),
    orderBy: [asc(drawWinner.createdAt)],
  });

  if (pendingWinner) {
    await db
      .update(drawWinner)
      .set({
        proofStatus: "pending",
        proofSubmittedAt: new Date(),
        proofImageData: "data:image/png;base64,seed",
        updatedAt: new Date(),
      })
      .where(eq(drawWinner.id, pendingWinner.id));
  }
}

async function seedBookingsAndScores() {
  const teeTimeRows = await db.query.teeTime.findMany({
    orderBy: [asc(teeTime.startsAt)],
    limit: 6,
  });

  if (!teeTimeRows.length) return;

  const activePlayers = players.slice(1);
  for (let i = 0; i < activePlayers.length; i += 1) {
    const player = activePlayers[i];
    const slot = teeTimeRows[i % teeTimeRows.length];
    const bookingId = `booking_${player.id}`;
    const scorecardId = `scorecard_${player.id}`;

    await db
      .insert(teeBooking)
      .values({
        id: bookingId,
        teeTimeId: slot.id,
        userId: player.id,
        players: 2,
        status: i % 2 === 0 ? "confirmed" : "checked_in",
        notes: i === 0 ? "Twilight round with a guest" : null,
      })
      .onConflictDoUpdate({
        target: teeBooking.id,
        set: {
          teeTimeId: slot.id,
          userId: player.id,
          players: 2,
          status: i % 2 === 0 ? "confirmed" : "checked_in",
          notes: i === 0 ? "Twilight round with a guest" : null,
          updatedAt: new Date(),
        },
      });

    const totalStrokes = 72 + i * 2;
    const totalPutts = 31 + i;
    const fairwaysHit = 9 + i;
    const gir = 8 + i;

    await db
      .insert(scorecard)
      .values({
        id: scorecardId,
        userId: player.id,
        courseId: slot.courseId,
        teeBookingId: bookingId,
        playedAt: new Date(Date.now() - (i + 1) * 1000 * 60 * 60 * 24),
        totalStrokes,
        totalPutts,
        fairwaysHit,
        greensInRegulation: gir,
        status: "verified",
      })
      .onConflictDoUpdate({
        target: scorecard.id,
        set: {
          totalStrokes,
          totalPutts,
          fairwaysHit,
          greensInRegulation: gir,
          status: "verified",
          updatedAt: new Date(),
        },
      });

    await db
      .insert(leaderboardEntry)
      .values({
        id: `leader_${player.id}`,
        courseId: slot.courseId,
        userId: player.id,
        scorecardId,
        playedAt: new Date(Date.now() - (i + 1) * 1000 * 60 * 60 * 24),
        scoreToPar: totalStrokes - 72,
        totalStrokes,
        totalPutts,
      })
      .onConflictDoUpdate({
        target: [leaderboardEntry.courseId, leaderboardEntry.userId, leaderboardEntry.scorecardId],
        set: {
          playedAt: new Date(Date.now() - (i + 1) * 1000 * 60 * 60 * 24),
          scoreToPar: totalStrokes - 72,
          totalStrokes,
          totalPutts,
        },
      });
  }

  await db
    .update(teeTime)
    .set({
      bookedSlots: sql`LEAST(${teeTime.slots}, ${teeTime.bookedSlots} + 1)`,
      updatedAt: new Date(),
    })
    .where(inArray(teeTime.id, teeTimeRows.map((item) => item.id)));
}

async function cleanupRemovedSeedRows() {
  const playerIds = players.map((p) => p.id);
  const courseIds = courses.map((c) => c.id);

  await db
    .delete(playerMembership)
    .where(and(inArray(playerMembership.userId, playerIds), sql`${playerMembership.isActive} = false`));

  const orphanTeeTimes = await db
    .select({ id: teeTime.id })
    .from(teeTime)
    .where(and(inArray(teeTime.courseId, courseIds), lte(teeTime.startsAt, new Date(Date.now() - 1000 * 60 * 60 * 24 * 7))));

  if (orphanTeeTimes.length > 10) {
    const staleIds = orphanTeeTimes.slice(10).map((row) => row.id);
    await db.delete(teeTime).where(inArray(teeTime.id, staleIds));
  }

  const adminExists = await db.query.user.findFirst({
    where: eq(user.id, "user_admin"),
  });

  if (!adminExists) {
    throw new Error("Seed consistency check failed: admin user missing.");
  }
}

async function printSummary() {
  const [courseCount] = await db.select({ count: sql<number>`count(*)::int` }).from(golfCourse);
  const [userCount] = await db.select({ count: sql<number>`count(*)::int` }).from(user);
  const [teeCount] = await db.select({ count: sql<number>`count(*)::int` }).from(teeTime);
  const [bookingCount] = await db.select({ count: sql<number>`count(*)::int` }).from(teeBooking);
  const [charityCount] = await db.select({ count: sql<number>`count(*)::int` }).from(charity);
  const [subscriptionCount] = await db.select({ count: sql<number>`count(*)::int` }).from(userSubscription);
  const [drawCount] = await db.select({ count: sql<number>`count(*)::int` }).from(monthlyDraw);
  const [winnerCount] = await db.select({ count: sql<number>`count(*)::int` }).from(drawWinner);
  const [entryCount] = await db.select({ count: sql<number>`count(*)::int` }).from(drawEntry);
  const [planCount] = await db.select({ count: sql<number>`count(*)::int` }).from(subscriptionPlan);

  console.log("Seed complete");
  console.log(`Courses: ${courseCount.count}`);
  console.log(`Users: ${userCount.count}`);
  console.log(`Tee Times: ${teeCount.count}`);
  console.log(`Bookings: ${bookingCount.count}`);
  console.log(`Charities: ${charityCount.count}`);
  console.log(`Plans: ${planCount.count}`);
  console.log(`Subscriptions: ${subscriptionCount.count}`);
  console.log(`Draws: ${drawCount.count}`);
  console.log(`Draw entries: ${entryCount.count}`);
  console.log(`Winners: ${winnerCount.count}`);
  console.log("Demo login: admin@fairwayos.app / " + seedPassword);
}

async function main() {
  await seedCourses();
  await seedUsers();
  await seedBusiness();
  await seedBookingsAndScores();
  const poolId = await ensureDefaultPool();
  await seedPoolParticipantsIfEmpty(poolId);
  await cleanupRemovedSeedRows();
  await printSummary();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$client.end();
  });
