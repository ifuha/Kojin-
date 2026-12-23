ALTER TABLE "comments" ADD COLUMN "target_line" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "comments" ALTER COLUMN "target_line" DROP DEFAULT;
