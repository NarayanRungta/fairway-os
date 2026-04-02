"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const scorecardSchema = z.object({
  bookingId: z.string().optional(),
  courseId: z.string().min(1),
  playedAt: z.string().min(1),
  totalStrokes: z.number().int().min(40).max(140),
  totalPutts: z.number().int().min(10).max(90),
  fairwaysHit: z.number().int().min(0).max(18),
  greensInRegulation: z.number().int().min(0).max(18),
});

type ScorecardValues = z.infer<typeof scorecardSchema>;

export function ScorecardForm({
  courseId,
  bookingId,
  coursePar,
}: {
  courseId: string;
  bookingId?: string;
  coursePar: number;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const form = useForm<ScorecardValues>({
    resolver: zodResolver(scorecardSchema),
    defaultValues: {
      bookingId,
      courseId,
      playedAt: new Date().toISOString().slice(0, 10),
      totalStrokes: coursePar + 10,
      totalPutts: 32,
      fairwaysHit: 8,
      greensInRegulation: 7,
    },
  });

  const submit = (values: ScorecardValues) => {
    startTransition(async () => {
      const scoreToPar = values.totalStrokes - coursePar;

      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mode: "scorecard",
          ...values,
          playedAt: new Date(values.playedAt).toISOString(),
          scoreToPar,
        }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(payload.error ?? "Could not submit scorecard");
        return;
      }

      toast.success("Scorecard submitted to leaderboard");
      router.push("/leaderboard");
      router.refresh();
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-[var(--font-display)] text-2xl">Submit Round</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={form.handleSubmit(submit)}>
          <input type="hidden" {...form.register("courseId")} />
          <input type="hidden" {...form.register("bookingId")} />

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="playedAt">Played on</Label>
            <Input id="playedAt" type="date" {...form.register("playedAt")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="totalStrokes">Total strokes</Label>
            <Input
              id="totalStrokes"
              type="number"
              {...form.register("totalStrokes", { valueAsNumber: true })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="totalPutts">Total putts</Label>
            <Input
              id="totalPutts"
              type="number"
              {...form.register("totalPutts", { valueAsNumber: true })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="fairwaysHit">Fairways hit</Label>
            <Input
              id="fairwaysHit"
              type="number"
              {...form.register("fairwaysHit", { valueAsNumber: true })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="greensInRegulation">Greens in regulation</Label>
            <Input
              id="greensInRegulation"
              type="number"
              {...form.register("greensInRegulation", { valueAsNumber: true })}
            />
          </div>

          <Button type="submit" className="sm:col-span-2" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting
              </>
            ) : (
              "Submit scorecard"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
