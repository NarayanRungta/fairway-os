import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  charity,
  charityContribution,
  independentDonation,
  stablefordScore,
  subscriptionPayment,
  subscriptionPlan,
  user,
  userSubscription,
} from "@/db/schema";
import { AppError } from "@/server/errors";

export async function ensureDefaultPlans() {
  const plans = await db.query.subscriptionPlan.findMany({
    orderBy: [asc(subscriptionPlan.price)],
  });

  if (plans.length >= 2) {
    return plans;
  }

  await db
    .insert(subscriptionPlan)
    .values([
      {
        id: crypto.randomUUID(),
        slug: "monthly",
        name: "Monthly",
        interval: "monthly",
        price: "25.00",
        discountPercent: 0,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: crypto.randomUUID(),
        slug: "yearly",
        name: "Yearly",
        interval: "yearly",
        price: "240.00",
        discountPercent: 20,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ])
    .onConflictDoNothing({
      target: subscriptionPlan.slug,
    });

  return db.query.subscriptionPlan.findMany({
    orderBy: [asc(subscriptionPlan.price)],
  });
}

export async function getCurrentSubscription(userId: string) {
  return db.query.userSubscription.findFirst({
    where: eq(userSubscription.userId, userId),
    with: {
      plan: true,
      charity: true,
      payments: {
        orderBy: [desc(subscriptionPayment.createdAt)],
        limit: 5,
      },
    },
    orderBy: [desc(userSubscription.createdAt)],
  });
}

export async function subscribeUser(input: {
  userId: string;
  planId: string;
  charityId: string;
  charityPercent: number;
}) {
  if (input.charityPercent < 10 || input.charityPercent > 90) {
    throw new AppError("Charity percentage must be between 10 and 90", 400, "INVALID_CHARITY_PERCENT");
  }

  return db.transaction(async (tx) => {
    const [plan, selectedCharity] = await Promise.all([
      tx.query.subscriptionPlan.findFirst({
        where: eq(subscriptionPlan.id, input.planId),
      }),
      tx.query.charity.findFirst({
        where: eq(charity.id, input.charityId),
      }),
    ]);

    if (!plan) {
      throw new AppError("Subscription plan not found", 404, "PLAN_NOT_FOUND");
    }

    if (!selectedCharity) {
      throw new AppError("Charity not found", 404, "CHARITY_NOT_FOUND");
    }

    const now = new Date();
    const renewsAt = new Date(now);
    if (plan.interval === "monthly") {
      renewsAt.setMonth(renewsAt.getMonth() + 1);
    } else {
      renewsAt.setFullYear(renewsAt.getFullYear() + 1);
    }

    const existing = await tx.query.userSubscription.findFirst({
      where: and(eq(userSubscription.userId, input.userId), eq(userSubscription.status, "active")),
    });

    if (existing) {
      await tx
        .update(userSubscription)
        .set({
          status: "cancelled",
          cancelledAt: now,
          updatedAt: now,
        })
        .where(eq(userSubscription.id, existing.id));
    }

    const [createdSubscription] = await tx
      .insert(userSubscription)
      .values({
        id: crypto.randomUUID(),
        userId: input.userId,
        planId: plan.id,
        charityId: selectedCharity.id,
        charityPercent: input.charityPercent,
        status: "active",
        provider: "internal",
        startedAt: now,
        renewsAt,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const [payment] = await tx
      .insert(subscriptionPayment)
      .values({
        id: crypto.randomUUID(),
        subscriptionId: createdSubscription.id,
        userId: input.userId,
        amount: plan.price,
        currency: "USD",
        status: "paid",
        paidAt: now,
        createdAt: now,
      })
      .returning();

    const charityAmount = (Number(plan.price) * (input.charityPercent / 100)).toFixed(2);

    await tx.insert(charityContribution).values({
      id: crypto.randomUUID(),
      userId: input.userId,
      charityId: selectedCharity.id,
      subscriptionPaymentId: payment.id,
      amount: charityAmount,
      source: "subscription",
      createdAt: now,
    });

    return createdSubscription;
  });
}

export async function cancelSubscription(userId: string, subscriptionId: string) {
  const [updated] = await db
    .update(userSubscription)
    .set({
      status: "cancelled",
      cancelledAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(userSubscription.id, subscriptionId), eq(userSubscription.userId, userId)))
    .returning();

  if (!updated) {
    throw new AppError("Subscription not found", 404, "SUBSCRIPTION_NOT_FOUND");
  }

  return updated;
}

export async function getSubscriptionStats() {
  const [activeSubscribers] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(userSubscription)
    .where(eq(userSubscription.status, "active"));

  const [totalRevenue] = await db
    .select({ amount: sql<string>`coalesce(sum(${subscriptionPayment.amount}), 0)::text` })
    .from(subscriptionPayment)
    .where(eq(subscriptionPayment.status, "paid"));

  const [totalCharity] = await db
    .select({ amount: sql<string>`coalesce(sum(${charityContribution.amount}), 0)::text` })
    .from(charityContribution);

  return {
    activeSubscribers: activeSubscribers?.count ?? 0,
    totalRevenue: Number(totalRevenue?.amount ?? "0"),
    totalCharity: Number(totalCharity?.amount ?? "0"),
  };
}

export async function upsertStablefordScore(input: {
  userId: string;
  score: number;
  playedAt: Date;
}) {
  if (input.score < 1 || input.score > 45) {
    throw new AppError("Score must be between 1 and 45", 400, "INVALID_STABLEFORD_SCORE");
  }

  const now = new Date();

  const [created] = await db
    .insert(stablefordScore)
    .values({
      id: crypto.randomUUID(),
      userId: input.userId,
      score: input.score,
      playedAt: input.playedAt,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  const scores = await db.query.stablefordScore.findMany({
    where: eq(stablefordScore.userId, input.userId),
    orderBy: [desc(stablefordScore.playedAt), desc(stablefordScore.createdAt)],
  });

  if (scores.length > 5) {
    const idsToDelete = scores.slice(5).map((entry) => entry.id);
    await db.delete(stablefordScore).where(inArray(stablefordScore.id, idsToDelete));
  }

  return created;
}

export async function listStablefordScores(userId: string) {
  return db.query.stablefordScore.findMany({
    where: eq(stablefordScore.userId, userId),
    orderBy: [desc(stablefordScore.playedAt), desc(stablefordScore.createdAt)],
    limit: 5,
  });
}

export async function listAdminUsers(limit = 50) {
  const users = await db.query.user.findMany({
    columns: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
    orderBy: [desc(user.createdAt)],
    limit,
  });

  const subscriptions = await db.query.userSubscription.findMany({
    where: inArray(
      userSubscription.userId,
      users.map((u) => u.id),
    ),
    with: {
      plan: {
        columns: {
          name: true,
          interval: true,
        },
      },
    },
    orderBy: [desc(userSubscription.createdAt)],
  });

  const latestScore = await db
    .select({
      userId: stablefordScore.userId,
      score: stablefordScore.score,
      playedAt: stablefordScore.playedAt,
    })
    .from(stablefordScore)
    .where(
      inArray(
        stablefordScore.userId,
        users.map((u) => u.id),
      ),
    )
    .orderBy(desc(stablefordScore.playedAt));

  const latestScoreByUser = new Map<string, { score: number; playedAt: Date }>();
  for (const row of latestScore) {
    if (!latestScoreByUser.has(row.userId)) {
      latestScoreByUser.set(row.userId, {
        score: row.score,
        playedAt: row.playedAt,
      });
    }
  }

  return users.map((u) => {
    const sub = subscriptions.find((s) => s.userId === u.id);
    return {
      ...u,
      subscription: sub
        ? {
            id: sub.id,
            status: sub.status,
            renewsAt: sub.renewsAt,
            planName: sub.plan.name,
            interval: sub.plan.interval,
          }
        : null,
      latestScore: latestScoreByUser.get(u.id) ?? null,
    };
  });
}

export async function adminAddScoreForUser(input: {
  userId: string;
  score: number;
  playedAt: Date;
}) {
  const targetUser = await db.query.user.findFirst({
    where: eq(user.id, input.userId),
    columns: { id: true },
  });

  if (!targetUser) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  return upsertStablefordScore(input);
}

export async function getUserFinanceSummary(userId: string) {
  const [subscriptionPaid, charityGiven, directDonations] = await Promise.all([
    db
      .select({ amount: sql<string>`coalesce(sum(${subscriptionPayment.amount}), 0)::text` })
      .from(subscriptionPayment)
      .where(and(eq(subscriptionPayment.userId, userId), eq(subscriptionPayment.status, "paid"))),
    db
      .select({ amount: sql<string>`coalesce(sum(${charityContribution.amount}), 0)::text` })
      .from(charityContribution)
      .where(eq(charityContribution.userId, userId)),
    db
      .select({ amount: sql<string>`coalesce(sum(${independentDonation.amount}), 0)::text` })
      .from(independentDonation)
      .where(and(eq(independentDonation.userId, userId), eq(independentDonation.status, "paid"))),
  ]);

  return {
    subscriptionPaid: Number(subscriptionPaid[0]?.amount ?? "0"),
    charityGiven: Number(charityGiven[0]?.amount ?? "0"),
    directDonations: Number(directDonations[0]?.amount ?? "0"),
  };
}
