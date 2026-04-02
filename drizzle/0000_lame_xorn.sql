CREATE TYPE "public"."booking_status" AS ENUM('confirmed', 'checked_in', 'cancelled', 'completed');--> statement-breakpoint
CREATE TYPE "public"."membership_tier" AS ENUM('visitor', 'member', 'premium');--> statement-breakpoint
CREATE TYPE "public"."scorecard_status" AS ENUM('in_progress', 'submitted', 'verified');--> statement-breakpoint
CREATE TYPE "public"."tee_time_source" AS ENUM('public', 'pro_shop');--> statement-breakpoint
CREATE TYPE "public"."tee_time_status" AS ENUM('open', 'limited', 'full', 'closed');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"last_request" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" text DEFAULT 'player' NOT NULL,
	"handicap" text,
	"home_course_id" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "course_hole" (
	"id" text PRIMARY KEY NOT NULL,
	"course_id" text NOT NULL,
	"hole_number" integer NOT NULL,
	"par" integer NOT NULL,
	"yardage" integer NOT NULL,
	"handicap_index" integer NOT NULL,
	CONSTRAINT "course_hole_course_id_hole_number_unique" UNIQUE("course_id","hole_number"),
	CONSTRAINT "course_hole_hole_number_check" CHECK ("course_hole"."hole_number" between 1 and 18)
);
--> statement-breakpoint
CREATE TABLE "golf_course" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"state" text NOT NULL,
	"country" text NOT NULL,
	"hero_image" text NOT NULL,
	"description" text NOT NULL,
	"holes" integer DEFAULT 18 NOT NULL,
	"par" integer NOT NULL,
	"yardage" integer NOT NULL,
	"slope" integer NOT NULL,
	"rating" numeric(4, 1) NOT NULL,
	"walkable" boolean DEFAULT true NOT NULL,
	"has_driving_range" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "golf_course_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "hole_score" (
	"id" text PRIMARY KEY NOT NULL,
	"scorecard_id" text NOT NULL,
	"hole_number" integer NOT NULL,
	"strokes" integer NOT NULL,
	"putts" integer DEFAULT 0 NOT NULL,
	"fairway_hit" boolean DEFAULT false NOT NULL,
	"green_in_regulation" boolean DEFAULT false NOT NULL,
	"penalty_strokes" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "hole_score_scorecard_hole_unique" UNIQUE("scorecard_id","hole_number"),
	CONSTRAINT "hole_score_hole_number_check" CHECK ("hole_score"."hole_number" between 1 and 18)
);
--> statement-breakpoint
CREATE TABLE "leaderboard_entry" (
	"id" text PRIMARY KEY NOT NULL,
	"course_id" text NOT NULL,
	"user_id" text NOT NULL,
	"scorecard_id" text NOT NULL,
	"played_at" timestamp NOT NULL,
	"score_to_par" integer NOT NULL,
	"total_strokes" integer NOT NULL,
	"total_putts" integer NOT NULL,
	CONSTRAINT "leaderboard_entry_course_user_scorecard_unique" UNIQUE("course_id","user_id","scorecard_id")
);
--> statement-breakpoint
CREATE TABLE "player_membership" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"course_id" text NOT NULL,
	"tier" "membership_tier" DEFAULT 'visitor' NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "player_membership_user_course_unique" UNIQUE("user_id","course_id")
);
--> statement-breakpoint
CREATE TABLE "scorecard" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"course_id" text NOT NULL,
	"tee_booking_id" text,
	"played_at" timestamp NOT NULL,
	"total_strokes" integer DEFAULT 0 NOT NULL,
	"total_putts" integer DEFAULT 0 NOT NULL,
	"fairways_hit" integer DEFAULT 0 NOT NULL,
	"greens_in_regulation" integer DEFAULT 0 NOT NULL,
	"status" "scorecard_status" DEFAULT 'in_progress' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tee_booking" (
	"id" text PRIMARY KEY NOT NULL,
	"tee_time_id" text NOT NULL,
	"user_id" text NOT NULL,
	"players" integer DEFAULT 1 NOT NULL,
	"status" "booking_status" DEFAULT 'confirmed' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tee_time" (
	"id" text PRIMARY KEY NOT NULL,
	"course_id" text NOT NULL,
	"starts_at" timestamp NOT NULL,
	"price" numeric(8, 2) NOT NULL,
	"slots" integer DEFAULT 4 NOT NULL,
	"booked_slots" integer DEFAULT 0 NOT NULL,
	"status" "tee_time_status" DEFAULT 'open' NOT NULL,
	"source" "tee_time_source" DEFAULT 'public' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_hole" ADD CONSTRAINT "course_hole_course_id_golf_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."golf_course"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hole_score" ADD CONSTRAINT "hole_score_scorecard_id_scorecard_id_fk" FOREIGN KEY ("scorecard_id") REFERENCES "public"."scorecard"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leaderboard_entry" ADD CONSTRAINT "leaderboard_entry_course_id_golf_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."golf_course"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leaderboard_entry" ADD CONSTRAINT "leaderboard_entry_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leaderboard_entry" ADD CONSTRAINT "leaderboard_entry_scorecard_id_scorecard_id_fk" FOREIGN KEY ("scorecard_id") REFERENCES "public"."scorecard"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_membership" ADD CONSTRAINT "player_membership_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_membership" ADD CONSTRAINT "player_membership_course_id_golf_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."golf_course"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scorecard" ADD CONSTRAINT "scorecard_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scorecard" ADD CONSTRAINT "scorecard_course_id_golf_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."golf_course"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scorecard" ADD CONSTRAINT "scorecard_tee_booking_id_tee_booking_id_fk" FOREIGN KEY ("tee_booking_id") REFERENCES "public"."tee_booking"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tee_booking" ADD CONSTRAINT "tee_booking_tee_time_id_tee_time_id_fk" FOREIGN KEY ("tee_time_id") REFERENCES "public"."tee_time"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tee_booking" ADD CONSTRAINT "tee_booking_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tee_time" ADD CONSTRAINT "tee_time_course_id_golf_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."golf_course"("id") ON DELETE cascade ON UPDATE no action;