ALTER TABLE "rate_limit" ADD COLUMN IF NOT EXISTS "id" text;--> statement-breakpoint
UPDATE "rate_limit" SET "id" = "key" WHERE "id" IS NULL;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'rate_limit'
      AND constraint_type = 'PRIMARY KEY'
      AND constraint_name <> 'rate_limit_pkey'
  ) THEN
    EXECUTE (
      SELECT 'ALTER TABLE "rate_limit" DROP CONSTRAINT "' || constraint_name || '"'
      FROM information_schema.table_constraints
      WHERE table_schema = 'public'
        AND table_name = 'rate_limit'
        AND constraint_type = 'PRIMARY KEY'
      LIMIT 1
    );
  END IF;
END
$$;--> statement-breakpoint
ALTER TABLE "rate_limit" ALTER COLUMN "id" SET NOT NULL;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'rate_limit'
      AND constraint_name = 'rate_limit_pkey'
      AND constraint_type = 'PRIMARY KEY'
  ) THEN
    ALTER TABLE "rate_limit" ADD CONSTRAINT "rate_limit_pkey" PRIMARY KEY ("id");
  END IF;
END
$$;--> statement-breakpoint
ALTER TABLE "rate_limit" ADD CONSTRAINT "rate_limit_key_unique" UNIQUE("key");
