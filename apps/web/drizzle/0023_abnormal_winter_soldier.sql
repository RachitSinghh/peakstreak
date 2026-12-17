CREATE TABLE "course_playlists" (
	"course_id" uuid NOT NULL,
	"user_playlist_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "course_playlists_course_id_user_playlist_id_pk" PRIMARY KEY("course_id","user_playlist_id")
);
--> statement-breakpoint
CREATE TABLE "courses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"share_alias" text,
	"short_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "courses_share_alias_unique" UNIQUE("share_alias")
);
--> statement-breakpoint
ALTER TABLE "course_playlists" ADD CONSTRAINT "course_playlists_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_playlists" ADD CONSTRAINT "course_playlists_user_playlist_id_user_playlists_id_fk" FOREIGN KEY ("user_playlist_id") REFERENCES "public"."user_playlists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "courses_user_idx" ON "courses" USING btree ("user_id");