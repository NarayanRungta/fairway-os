CREATE TYPE "public"."pool_pick_status" AS ENUM('pending', 'active', 'cut', 'finished');--> statement-breakpoint
CREATE TYPE "public"."pool_status" AS ENUM('scheduled', 'live', 'closed');--> statement-breakpoint
CREATE TABLE "weekly_pool" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"week_label" text NOT NULL,
	"starts_at" timestamp NOT NULL,
	"ends_at" timestamp NOT NULL,
	"entry_fee" numeric(8, 2) NOT NULL,
	"status" "pool_status" DEFAULT 'scheduled' NOT NULL,
	"total_pot" numeric(10, 2) DEFAULT '0' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "weekly_pool_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "weekly_pool_participant" (
	"id" text PRIMARY KEY NOT NULL,
	"pool_id" text NOT NULL,
	"user_id" text NOT NULL,
	"total_score_to_par" integer DEFAULT 0 NOT NULL,
	"total_strokes" integer DEFAULT 0 NOT NULL,
	"rank" integer DEFAULT 999 NOT NULL,
	"earnings" numeric(10, 2) DEFAULT '0' NOT NULL,
	"is_locked" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "weekly_pool_participant_pool_user_unique" UNIQUE("pool_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "weekly_pool_pick" (
	"id" text PRIMARY KEY NOT NULL,
	"participant_id" text NOT NULL,
	"course_id" text NOT NULL,
	"pick_label" text NOT NULL,
	"tee_time_at" timestamp NOT NULL,
	"live_score_to_par" integer DEFAULT 0 NOT NULL,
	"thru_holes" integer DEFAULT 0 NOT NULL,
	"status" "pool_pick_status" DEFAULT 'pending' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "weekly_pool_participant" ADD CONSTRAINT "weekly_pool_participant_pool_id_weekly_pool_id_fk" FOREIGN KEY ("pool_id") REFERENCES "public"."weekly_pool"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_pool_participant" ADD CONSTRAINT "weekly_pool_participant_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_pool_pick" ADD CONSTRAINT "weekly_pool_pick_participant_id_weekly_pool_participant_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."weekly_pool_participant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_pool_pick" ADD CONSTRAINT "weekly_pool_pick_course_id_golf_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."golf_course"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "weekly_pool_status_idx" ON "weekly_pool" USING btree ("status","starts_at");--> statement-breakpoint
CREATE INDEX "weekly_pool_participant_rank_idx" ON "weekly_pool_participant" USING btree ("pool_id","rank");--> statement-breakpoint
CREATE INDEX "weekly_pool_pick_status_idx" ON "weekly_pool_pick" USING btree ("status","tee_time_at");--> statement-breakpoint
CREATE INDEX "weekly_pool_pick_participant_idx" ON "weekly_pool_pick" USING btree ("participant_id");