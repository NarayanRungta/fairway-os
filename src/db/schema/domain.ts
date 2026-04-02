import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  decimal,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const bookingStatusEnum = pgEnum("booking_status", [
  "confirmed",
  "checked_in",
  "cancelled",
  "completed",
]);

export const teeTimeStatusEnum = pgEnum("tee_time_status", [
  "open",
  "limited",
  "full",
  "closed",
]);

export const teeTimeSourceEnum = pgEnum("tee_time_source", ["public", "pro_shop"]);

export const scorecardStatusEnum = pgEnum("scorecard_status", [
  "in_progress",
  "submitted",
  "verified",
]);

export const membershipTierEnum = pgEnum("membership_tier", [
  "visitor",
  "member",
  "premium",
]);

export const poolStatusEnum = pgEnum("pool_status", ["scheduled", "live", "closed"]);

export const poolPickStatusEnum = pgEnum("pool_pick_status", [
  "pending",
  "active",
  "cut",
  "finished",
]);

export const golfCourse = pgTable("golf_course", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  country: text("country").notNull(),
  heroImage: text("hero_image").notNull(),
  description: text("description").notNull(),
  holes: integer("holes").notNull().default(18),
  par: integer("par").notNull(),
  yardage: integer("yardage").notNull(),
  slope: integer("slope").notNull(),
  rating: decimal("rating", { precision: 4, scale: 1 }).notNull(),
  walkable: boolean("walkable").notNull().default(true),
  hasDrivingRange: boolean("has_driving_range").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const courseHole = pgTable(
  "course_hole",
  {
    id: text("id").primaryKey(),
    courseId: text("course_id")
      .notNull()
      .references(() => golfCourse.id, { onDelete: "cascade" }),
    holeNumber: integer("hole_number").notNull(),
    par: integer("par").notNull(),
    yardage: integer("yardage").notNull(),
    handicapIndex: integer("handicap_index").notNull(),
  },
  (table) => [
    unique("course_hole_course_id_hole_number_unique").on(
      table.courseId,
      table.holeNumber,
    ),
    check("course_hole_hole_number_check", sql`${table.holeNumber} between 1 and 18`),
  ],
);

export const teeTime = pgTable("tee_time", {
  id: text("id").primaryKey(),
  courseId: text("course_id")
    .notNull()
    .references(() => golfCourse.id, { onDelete: "cascade" }),
  startsAt: timestamp("starts_at").notNull(),
  price: decimal("price", { precision: 8, scale: 2 }).notNull(),
  slots: integer("slots").notNull().default(4),
  bookedSlots: integer("booked_slots").notNull().default(0),
  status: teeTimeStatusEnum("status").notNull().default("open"),
  source: teeTimeSourceEnum("source").notNull().default("public"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
},
(table) => [
  index("tee_time_course_starts_idx").on(table.courseId, table.startsAt),
  index("tee_time_status_idx").on(table.status),
]);

export const teeBooking = pgTable("tee_booking", {
  id: text("id").primaryKey(),
  teeTimeId: text("tee_time_id")
    .notNull()
    .references(() => teeTime.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  players: integer("players").notNull().default(1),
  status: bookingStatusEnum("status").notNull().default("confirmed"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
},
(table) => [
  index("tee_booking_user_status_idx").on(table.userId, table.status),
  index("tee_booking_tee_time_idx").on(table.teeTimeId),
]);

export const playerMembership = pgTable(
  "player_membership",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    courseId: text("course_id")
      .notNull()
      .references(() => golfCourse.id, { onDelete: "cascade" }),
    tier: membershipTierEnum("tier").notNull().default("visitor"),
    startedAt: timestamp("started_at").notNull().defaultNow(),
    isActive: boolean("is_active").notNull().default(true),
  },
  (table) => [unique("player_membership_user_course_unique").on(table.userId, table.courseId)],
);

export const scorecard = pgTable("scorecard", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  courseId: text("course_id")
    .notNull()
    .references(() => golfCourse.id, { onDelete: "cascade" }),
  teeBookingId: text("tee_booking_id").references(() => teeBooking.id, {
    onDelete: "set null",
  }),
  playedAt: timestamp("played_at").notNull(),
  totalStrokes: integer("total_strokes").notNull().default(0),
  totalPutts: integer("total_putts").notNull().default(0),
  fairwaysHit: integer("fairways_hit").notNull().default(0),
  greensInRegulation: integer("greens_in_regulation").notNull().default(0),
  status: scorecardStatusEnum("status").notNull().default("in_progress"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
},
(table) => [
  index("scorecard_user_played_idx").on(table.userId, table.playedAt),
  index("scorecard_course_played_idx").on(table.courseId, table.playedAt),
]);

export const holeScore = pgTable(
  "hole_score",
  {
    id: text("id").primaryKey(),
    scorecardId: text("scorecard_id")
      .notNull()
      .references(() => scorecard.id, { onDelete: "cascade" }),
    holeNumber: integer("hole_number").notNull(),
    strokes: integer("strokes").notNull(),
    putts: integer("putts").notNull().default(0),
    fairwayHit: boolean("fairway_hit").notNull().default(false),
    greenInRegulation: boolean("green_in_regulation").notNull().default(false),
    penaltyStrokes: integer("penalty_strokes").notNull().default(0),
  },
  (table) => [
    unique("hole_score_scorecard_hole_unique").on(table.scorecardId, table.holeNumber),
    check("hole_score_hole_number_check", sql`${table.holeNumber} between 1 and 18`),
  ],
);

export const leaderboardEntry = pgTable(
  "leaderboard_entry",
  {
    id: text("id").primaryKey(),
    courseId: text("course_id")
      .notNull()
      .references(() => golfCourse.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    scorecardId: text("scorecard_id")
      .notNull()
      .references(() => scorecard.id, { onDelete: "cascade" }),
    playedAt: timestamp("played_at").notNull(),
    scoreToPar: integer("score_to_par").notNull(),
    totalStrokes: integer("total_strokes").notNull(),
    totalPutts: integer("total_putts").notNull(),
  },
  (table) => [
    unique("leaderboard_entry_course_user_scorecard_unique").on(
      table.courseId,
      table.userId,
      table.scorecardId,
    ),
    index("leaderboard_course_rank_idx").on(table.courseId, table.scoreToPar, table.playedAt),
  ],
);

export const weeklyPool = pgTable(
  "weekly_pool",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    weekLabel: text("week_label").notNull(),
    startsAt: timestamp("starts_at").notNull(),
    endsAt: timestamp("ends_at").notNull(),
    entryFee: decimal("entry_fee", { precision: 8, scale: 2 }).notNull(),
    status: poolStatusEnum("status").notNull().default("scheduled"),
    totalPot: decimal("total_pot", { precision: 10, scale: 2 }).notNull().default("0"),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("weekly_pool_status_idx").on(table.status, table.startsAt)],
);

export const weeklyPoolParticipant = pgTable(
  "weekly_pool_participant",
  {
    id: text("id").primaryKey(),
    poolId: text("pool_id")
      .notNull()
      .references(() => weeklyPool.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    totalScoreToPar: integer("total_score_to_par").notNull().default(0),
    totalStrokes: integer("total_strokes").notNull().default(0),
    rank: integer("rank").notNull().default(999),
    earnings: decimal("earnings", { precision: 10, scale: 2 }).notNull().default("0"),
    isLocked: boolean("is_locked").notNull().default(false),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    unique("weekly_pool_participant_pool_user_unique").on(table.poolId, table.userId),
    index("weekly_pool_participant_rank_idx").on(table.poolId, table.rank),
  ],
);

export const weeklyPoolPick = pgTable(
  "weekly_pool_pick",
  {
    id: text("id").primaryKey(),
    participantId: text("participant_id")
      .notNull()
      .references(() => weeklyPoolParticipant.id, { onDelete: "cascade" }),
    courseId: text("course_id")
      .notNull()
      .references(() => golfCourse.id, { onDelete: "cascade" }),
    pickLabel: text("pick_label").notNull(),
    teeTimeAt: timestamp("tee_time_at").notNull(),
    liveScoreToPar: integer("live_score_to_par").notNull().default(0),
    thruHoles: integer("thru_holes").notNull().default(0),
    status: poolPickStatusEnum("status").notNull().default("pending"),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("weekly_pool_pick_status_idx").on(table.status, table.teeTimeAt),
    index("weekly_pool_pick_participant_idx").on(table.participantId),
  ],
);
