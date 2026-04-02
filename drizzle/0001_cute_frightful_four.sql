CREATE INDEX "leaderboard_course_rank_idx" ON "leaderboard_entry" USING btree ("course_id","score_to_par","played_at");--> statement-breakpoint
CREATE INDEX "scorecard_user_played_idx" ON "scorecard" USING btree ("user_id","played_at");--> statement-breakpoint
CREATE INDEX "scorecard_course_played_idx" ON "scorecard" USING btree ("course_id","played_at");--> statement-breakpoint
CREATE INDEX "tee_booking_user_status_idx" ON "tee_booking" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "tee_booking_tee_time_idx" ON "tee_booking" USING btree ("tee_time_id");--> statement-breakpoint
CREATE INDEX "tee_time_course_starts_idx" ON "tee_time" USING btree ("course_id","starts_at");--> statement-breakpoint
CREATE INDEX "tee_time_status_idx" ON "tee_time" USING btree ("status");