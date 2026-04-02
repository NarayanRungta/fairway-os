"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const formSchema = z.object({
  teeTimeId: z.string().min(1),
  players: z.number().int().min(1).max(4),
  notes: z.string().max(280).optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function BookingForm({
  teeTimeId,
  onSuccess,
}: {
  teeTimeId: string;
  onSuccess?: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      teeTimeId,
      players: 1,
      notes: "",
    },
  });

  const submit = (values: FormValues) => {
    startTransition(async () => {
      try {
        const response = await fetch("/api/bookings", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(values),
        });

        const payload = (await response.json()) as { error?: string };
        if (!response.ok) {
          toast.error(payload.error ?? "Could not create booking");
          return;
        }

        toast.success("Tee time reserved successfully");
        onSuccess?.();
      } catch {
        toast.error("Something went wrong while booking");
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-[var(--font-display)] text-2xl">Reserve This Slot</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-4">
          <input type="hidden" {...form.register("teeTimeId")} />

          <div className="space-y-2">
            <Label htmlFor="players">Players</Label>
            <Input
              id="players"
              type="number"
              min={1}
              max={4}
              {...form.register("players", { valueAsNumber: true })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              maxLength={280}
              placeholder="Cart preference, rental clubs, or pairing notes"
              {...form.register("notes")}
            />
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Booking...
              </>
            ) : (
              "Confirm booking"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
