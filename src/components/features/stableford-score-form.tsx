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

const schema = z.object({
  score: z.number().int().min(1).max(45),
  playedAt: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

export function StablefordScoreForm() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      score: 36,
      playedAt: new Date().toISOString().slice(0, 10),
    },
  });

  const submit = (values: FormValues) => {
    startTransition(async () => {
      const response = await fetch("/api/scores", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          score: values.score,
          playedAt: new Date(values.playedAt).toISOString(),
        }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(payload.error ?? "Could not submit score");
        return;
      }

      toast.success("Score submitted. Latest 5 scores retained automatically.");
      router.refresh();
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-[var(--font-display)] text-3xl">Stableford Scores</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={form.handleSubmit(submit)}>
          <div className="space-y-2">
            <Label htmlFor="score">Score (1-45)</Label>
            <Input id="score" type="number" {...form.register("score", { valueAsNumber: true })} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="playedAt">Date</Label>
            <Input id="playedAt" type="date" {...form.register("playedAt")} />
          </div>

          <Button type="submit" className="sm:col-span-2" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save score"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
