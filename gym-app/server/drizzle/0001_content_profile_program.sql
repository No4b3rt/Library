ALTER TABLE "exercises" ADD COLUMN "content" jsonb;--> statement-breakpoint
ALTER TABLE "exercises" ADD COLUMN "description" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "routines" ADD COLUMN "program" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "profile" jsonb;