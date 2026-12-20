ALTER TABLE "users" ADD COLUMN "bodyweight_kg" real;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "bodyweight_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "workouts" ADD COLUMN "bodyweight_kg" real;