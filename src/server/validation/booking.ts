import { z } from "zod";

export const createBookingSchema = z.object({
  teeTimeId: z.string().min(1),
  players: z.coerce.number().int().min(1).max(4),
  notes: z.string().max(280).optional(),
});

export const cancelBookingSchema = z.object({
  bookingId: z.string().min(1),
});

export const submitScorecardSchema = z.object({
  bookingId: z.string().optional(),
  courseId: z.string().min(1),
  playedAt: z.coerce.date(),
  totalStrokes: z.coerce.number().int().min(40).max(140),
  totalPutts: z.coerce.number().int().min(10).max(90),
  fairwaysHit: z.coerce.number().int().min(0).max(18),
  greensInRegulation: z.coerce.number().int().min(0).max(18),
  scoreToPar: z.coerce.number().int().min(-30).max(60),
});

export const createTeeTimeSchema = z.object({
  courseId: z.string().min(1),
  startsAt: z.coerce.date(),
  price: z.coerce.number().positive().max(1000),
  slots: z.coerce.number().int().min(1).max(4),
  source: z.enum(["public", "pro_shop"]),
});
