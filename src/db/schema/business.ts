import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  decimal,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const subscriptionIntervalEnum = pgEnum("subscription_interval", ["monthly", "yearly"]);
export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "pending",
  "active",
  "cancelled",
  "lapsed",
  "inactive",
]);
export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "paid",
  "failed",
  "refunded",
]);
export const drawLogicEnum = pgEnum("draw_logic", ["random", "algorithmic"]);
export const drawStatusEnum = pgEnum("draw_status", ["draft", "simulated", "published"]);
export const proofStatusEnum = pgEnum("proof_status", [
  "not_submitted",
  "pending",
  "approved",
  "rejected",
]);
export const payoutStatusEnum = pgEnum("payout_status", ["pending", "paid"]);
export const contributionSourceEnum = pgEnum("contribution_source", ["subscription", "independent"]);

export const charity = pgTable(
  "charity",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    shortDescription: text("short_description").notNull(),
    description: text("description").notNull(),
    imageUrl: text("image_url").notNull(),
    websiteUrl: text("website_url"),
    country: text("country").notNull().default("IN"),
    isFeatured: boolean("is_featured").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("charity_featured_idx").on(table.isFeatured)],
);

export const charityEvent = pgTable(
  "charity_event",
  {
    id: text("id").primaryKey(),
    charityId: text("charity_id")
      .notNull()
      .references(() => charity.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    location: text("location").notNull(),
    eventDate: timestamp("event_date").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("charity_event_date_idx").on(table.charityId, table.eventDate)],
);

export const subscriptionPlan = pgTable("subscription_plan", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  interval: subscriptionIntervalEnum("interval").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  discountPercent: integer("discount_percent").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const userSubscription = pgTable(
  "user_subscription",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    planId: text("plan_id")
      .notNull()
      .references(() => subscriptionPlan.id, { onDelete: "restrict" }),
    charityId: text("charity_id")
      .notNull()
      .references(() => charity.id, { onDelete: "restrict" }),
    charityPercent: integer("charity_percent").notNull().default(10),
    status: subscriptionStatusEnum("status").notNull().default("pending"),
    provider: text("provider").notNull().default("internal"),
    providerCustomerId: text("provider_customer_id"),
    providerSubscriptionId: text("provider_subscription_id"),
    startedAt: timestamp("started_at"),
    renewsAt: timestamp("renews_at"),
    cancelledAt: timestamp("cancelled_at"),
    lapsedAt: timestamp("lapsed_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    check("user_subscription_charity_percent_check", sql`${table.charityPercent} between 10 and 90`),
    index("user_subscription_user_status_idx").on(table.userId, table.status),
  ],
);

export const subscriptionPayment = pgTable(
  "subscription_payment",
  {
    id: text("id").primaryKey(),
    subscriptionId: text("subscription_id")
      .notNull()
      .references(() => userSubscription.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    currency: text("currency").notNull().default("USD"),
    status: paymentStatusEnum("status").notNull().default("pending"),
    providerPaymentId: text("provider_payment_id"),
    paidAt: timestamp("paid_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("subscription_payment_user_status_idx").on(table.userId, table.status)],
);

export const charityContribution = pgTable(
  "charity_contribution",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    charityId: text("charity_id")
      .notNull()
      .references(() => charity.id, { onDelete: "restrict" }),
    subscriptionPaymentId: text("subscription_payment_id").references(() => subscriptionPayment.id, {
      onDelete: "set null",
    }),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    source: contributionSourceEnum("source").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("charity_contribution_charity_idx").on(table.charityId, table.createdAt)],
);

export const independentDonation = pgTable(
  "independent_donation",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    charityId: text("charity_id")
      .notNull()
      .references(() => charity.id, { onDelete: "restrict" }),
    donorName: text("donor_name"),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    message: text("message"),
    status: paymentStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("independent_donation_charity_idx").on(table.charityId, table.createdAt)],
);

export const stablefordScore = pgTable(
  "stableford_score",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    score: integer("score").notNull(),
    playedAt: timestamp("played_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    check("stableford_score_range_check", sql`${table.score} between 1 and 45`),
    index("stableford_score_user_played_idx").on(table.userId, table.playedAt),
  ],
);

export const monthlyDraw = pgTable(
  "monthly_draw",
  {
    id: text("id").primaryKey(),
    monthKey: text("month_key").notNull().unique(),
    logic: drawLogicEnum("logic").notNull().default("random"),
    status: drawStatusEnum("status").notNull().default("draft"),
    numbers: jsonb("numbers").$type<number[]>().notNull(),
    simulatedNumbers: jsonb("simulated_numbers").$type<number[]>(),
    totalPrizePool: decimal("total_prize_pool", { precision: 12, scale: 2 }).notNull().default("0"),
    fiveMatchPool: decimal("five_match_pool", { precision: 12, scale: 2 }).notNull().default("0"),
    fourMatchPool: decimal("four_match_pool", { precision: 12, scale: 2 }).notNull().default("0"),
    threeMatchPool: decimal("three_match_pool", { precision: 12, scale: 2 }).notNull().default("0"),
    jackpotCarryIn: decimal("jackpot_carry_in", { precision: 12, scale: 2 }).notNull().default("0"),
    jackpotCarryOut: decimal("jackpot_carry_out", { precision: 12, scale: 2 }).notNull().default("0"),
    publishedAt: timestamp("published_at"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("monthly_draw_status_idx").on(table.status, table.monthKey)],
);

export const drawEntry = pgTable(
  "draw_entry",
  {
    id: text("id").primaryKey(),
    drawId: text("draw_id")
      .notNull()
      .references(() => monthlyDraw.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    numbers: jsonb("numbers").$type<number[]>().notNull(),
    source: text("source").notNull().default("latest_scores"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [unique("draw_entry_draw_user_unique").on(table.drawId, table.userId)],
);

export const drawWinner = pgTable(
  "draw_winner",
  {
    id: text("id").primaryKey(),
    drawId: text("draw_id")
      .notNull()
      .references(() => monthlyDraw.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    entryId: text("entry_id")
      .notNull()
      .references(() => drawEntry.id, { onDelete: "cascade" }),
    matchCount: integer("match_count").notNull(),
    payoutAmount: decimal("payout_amount", { precision: 12, scale: 2 }).notNull().default("0"),
    proofStatus: proofStatusEnum("proof_status").notNull().default("not_submitted"),
    proofImageData: text("proof_image_data"),
    proofImageUrl: text("proof_image_url"),
    proofSubmittedAt: timestamp("proof_submitted_at"),
    payoutStatus: payoutStatusEnum("payout_status").notNull().default("pending"),
    payoutMarkedAt: timestamp("payout_marked_at"),
    verifiedBy: text("verified_by").references(() => user.id, { onDelete: "set null" }),
    verificationNotes: text("verification_notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    check("draw_winner_match_count_check", sql`${table.matchCount} between 3 and 5`),
    index("draw_winner_draw_match_idx").on(table.drawId, table.matchCount),
    index("draw_winner_user_idx").on(table.userId),
  ],
);
