CREATE TYPE "public"."contribution_source" AS ENUM('subscription', 'independent');--> statement-breakpoint
CREATE TYPE "public"."draw_logic" AS ENUM('random', 'algorithmic');--> statement-breakpoint
CREATE TYPE "public"."draw_status" AS ENUM('draft', 'simulated', 'published');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('pending', 'paid', 'failed', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."payout_status" AS ENUM('pending', 'paid');--> statement-breakpoint
CREATE TYPE "public"."proof_status" AS ENUM('not_submitted', 'pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."subscription_interval" AS ENUM('monthly', 'yearly');--> statement-breakpoint
CREATE TYPE "public"."subscription_status" AS ENUM('pending', 'active', 'cancelled', 'lapsed', 'inactive');--> statement-breakpoint
CREATE TABLE "charity" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"short_description" text NOT NULL,
	"description" text NOT NULL,
	"image_url" text NOT NULL,
	"website_url" text,
	"country" text DEFAULT 'IN' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "charity_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "charity_contribution" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"charity_id" text NOT NULL,
	"subscription_payment_id" text,
	"amount" numeric(10, 2) NOT NULL,
	"source" "contribution_source" NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "charity_event" (
	"id" text PRIMARY KEY NOT NULL,
	"charity_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"location" text NOT NULL,
	"event_date" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "draw_entry" (
	"id" text PRIMARY KEY NOT NULL,
	"draw_id" text NOT NULL,
	"user_id" text NOT NULL,
	"numbers" jsonb NOT NULL,
	"source" text DEFAULT 'latest_scores' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "draw_entry_draw_user_unique" UNIQUE("draw_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "draw_winner" (
	"id" text PRIMARY KEY NOT NULL,
	"draw_id" text NOT NULL,
	"user_id" text NOT NULL,
	"entry_id" text NOT NULL,
	"match_count" integer NOT NULL,
	"payout_amount" numeric(12, 2) DEFAULT '0' NOT NULL,
	"proof_status" "proof_status" DEFAULT 'not_submitted' NOT NULL,
	"proof_image_data" text,
	"proof_image_url" text,
	"proof_submitted_at" timestamp,
	"payout_status" "payout_status" DEFAULT 'pending' NOT NULL,
	"payout_marked_at" timestamp,
	"verified_by" text,
	"verification_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "draw_winner_match_count_check" CHECK ("draw_winner"."match_count" between 3 and 5)
);
--> statement-breakpoint
CREATE TABLE "independent_donation" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"charity_id" text NOT NULL,
	"donor_name" text,
	"amount" numeric(10, 2) NOT NULL,
	"message" text,
	"status" "payment_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "monthly_draw" (
	"id" text PRIMARY KEY NOT NULL,
	"month_key" text NOT NULL,
	"logic" "draw_logic" DEFAULT 'random' NOT NULL,
	"status" "draw_status" DEFAULT 'draft' NOT NULL,
	"numbers" jsonb NOT NULL,
	"simulated_numbers" jsonb,
	"total_prize_pool" numeric(12, 2) DEFAULT '0' NOT NULL,
	"five_match_pool" numeric(12, 2) DEFAULT '0' NOT NULL,
	"four_match_pool" numeric(12, 2) DEFAULT '0' NOT NULL,
	"three_match_pool" numeric(12, 2) DEFAULT '0' NOT NULL,
	"jackpot_carry_in" numeric(12, 2) DEFAULT '0' NOT NULL,
	"jackpot_carry_out" numeric(12, 2) DEFAULT '0' NOT NULL,
	"published_at" timestamp,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "monthly_draw_month_key_unique" UNIQUE("month_key")
);
--> statement-breakpoint
CREATE TABLE "stableford_score" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"score" integer NOT NULL,
	"played_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "stableford_score_range_check" CHECK ("stableford_score"."score" between 1 and 45)
);
--> statement-breakpoint
CREATE TABLE "subscription_payment" (
	"id" text PRIMARY KEY NOT NULL,
	"subscription_id" text NOT NULL,
	"user_id" text NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"currency" text DEFAULT 'USD' NOT NULL,
	"status" "payment_status" DEFAULT 'pending' NOT NULL,
	"provider_payment_id" text,
	"paid_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscription_plan" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"interval" "subscription_interval" NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"discount_percent" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "subscription_plan_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "user_subscription" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"plan_id" text NOT NULL,
	"charity_id" text NOT NULL,
	"charity_percent" integer DEFAULT 10 NOT NULL,
	"status" "subscription_status" DEFAULT 'pending' NOT NULL,
	"provider" text DEFAULT 'internal' NOT NULL,
	"provider_customer_id" text,
	"provider_subscription_id" text,
	"started_at" timestamp,
	"renews_at" timestamp,
	"cancelled_at" timestamp,
	"lapsed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_subscription_charity_percent_check" CHECK ("user_subscription"."charity_percent" between 10 and 90)
);
--> statement-breakpoint
ALTER TABLE "charity_contribution" ADD CONSTRAINT "charity_contribution_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charity_contribution" ADD CONSTRAINT "charity_contribution_charity_id_charity_id_fk" FOREIGN KEY ("charity_id") REFERENCES "public"."charity"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charity_contribution" ADD CONSTRAINT "charity_contribution_subscription_payment_id_subscription_payment_id_fk" FOREIGN KEY ("subscription_payment_id") REFERENCES "public"."subscription_payment"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charity_event" ADD CONSTRAINT "charity_event_charity_id_charity_id_fk" FOREIGN KEY ("charity_id") REFERENCES "public"."charity"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "draw_entry" ADD CONSTRAINT "draw_entry_draw_id_monthly_draw_id_fk" FOREIGN KEY ("draw_id") REFERENCES "public"."monthly_draw"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "draw_entry" ADD CONSTRAINT "draw_entry_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "draw_winner" ADD CONSTRAINT "draw_winner_draw_id_monthly_draw_id_fk" FOREIGN KEY ("draw_id") REFERENCES "public"."monthly_draw"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "draw_winner" ADD CONSTRAINT "draw_winner_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "draw_winner" ADD CONSTRAINT "draw_winner_entry_id_draw_entry_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."draw_entry"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "draw_winner" ADD CONSTRAINT "draw_winner_verified_by_user_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "independent_donation" ADD CONSTRAINT "independent_donation_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "independent_donation" ADD CONSTRAINT "independent_donation_charity_id_charity_id_fk" FOREIGN KEY ("charity_id") REFERENCES "public"."charity"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monthly_draw" ADD CONSTRAINT "monthly_draw_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stableford_score" ADD CONSTRAINT "stableford_score_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription_payment" ADD CONSTRAINT "subscription_payment_subscription_id_user_subscription_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."user_subscription"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription_payment" ADD CONSTRAINT "subscription_payment_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_subscription" ADD CONSTRAINT "user_subscription_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_subscription" ADD CONSTRAINT "user_subscription_plan_id_subscription_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."subscription_plan"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_subscription" ADD CONSTRAINT "user_subscription_charity_id_charity_id_fk" FOREIGN KEY ("charity_id") REFERENCES "public"."charity"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "charity_featured_idx" ON "charity" USING btree ("is_featured");--> statement-breakpoint
CREATE INDEX "charity_contribution_charity_idx" ON "charity_contribution" USING btree ("charity_id","created_at");--> statement-breakpoint
CREATE INDEX "charity_event_date_idx" ON "charity_event" USING btree ("charity_id","event_date");--> statement-breakpoint
CREATE INDEX "draw_winner_draw_match_idx" ON "draw_winner" USING btree ("draw_id","match_count");--> statement-breakpoint
CREATE INDEX "draw_winner_user_idx" ON "draw_winner" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "independent_donation_charity_idx" ON "independent_donation" USING btree ("charity_id","created_at");--> statement-breakpoint
CREATE INDEX "monthly_draw_status_idx" ON "monthly_draw" USING btree ("status","month_key");--> statement-breakpoint
CREATE INDEX "stableford_score_user_played_idx" ON "stableford_score" USING btree ("user_id","played_at");--> statement-breakpoint
CREATE INDEX "subscription_payment_user_status_idx" ON "subscription_payment" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "user_subscription_user_status_idx" ON "user_subscription" USING btree ("user_id","status");