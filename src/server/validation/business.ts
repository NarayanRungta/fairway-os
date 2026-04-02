import { z } from "zod";

export const subscribeSchema = z.object({
  planId: z.string().min(1),
  charityId: z.string().min(1),
  charityPercent: z.coerce.number().int().min(10).max(90),
});

export const stablefordScoreSchema = z.object({
  score: z.coerce.number().int().min(1).max(45),
  playedAt: z.coerce.date(),
});

export const donationSchema = z.object({
  charityId: z.string().min(1),
  amount: z.coerce.number().positive().max(100000),
  donorName: z.string().min(2).max(120).optional(),
  message: z.string().max(500).optional(),
});

export const drawSimulateSchema = z.object({
  drawId: z.string().min(1),
  logic: z.enum(["random", "algorithmic"]),
});

export const drawPublishSchema = z.object({
  drawId: z.string().min(1),
});

export const winnerVerifySchema = z.object({
  winnerId: z.string().min(1),
  approve: z.boolean(),
  notes: z.string().max(400).optional(),
});

export const winnerPayoutSchema = z.object({
  winnerId: z.string().min(1),
});

export const winnerProofSubmitSchema = z.object({
  winnerId: z.string().min(1),
  proofImageData: z.string().min(20),
});

export const charityUpsertSchema = z.object({
  id: z.string().optional(),
  slug: z.string().min(2).max(120),
  name: z.string().min(2).max(160),
  shortDescription: z.string().min(10).max(220),
  description: z.string().min(20).max(5000),
  imageUrl: z.string().url(),
  websiteUrl: z.string().url().optional(),
  country: z.string().min(2).max(4),
  isFeatured: z.boolean(),
});

export const charityEventUpsertSchema = z.object({
  id: z.string().optional(),
  charityId: z.string().min(1),
  title: z.string().min(2).max(180),
  description: z.string().min(10).max(1200),
  location: z.string().min(2).max(220),
  eventDate: z.coerce.date(),
});
