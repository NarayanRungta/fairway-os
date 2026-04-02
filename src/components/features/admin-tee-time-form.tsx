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
  courseId: z.string().min(1),
  startsAt: z.string().min(1),
  price: z.number().positive().max(1000),
  slots: z.number().int().min(1).max(4),
  source: z.enum(["public", "pro_shop"]),
});

type FormValues = z.infer<typeof schema>;

export function AdminTeeTimeForm({
  courseId,
  defaultStartsAt,
}: {
  courseId: string;
  defaultStartsAt: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      courseId,
      startsAt: defaultStartsAt,
      price: 99,
      slots: 4,
      source: "public",
    },
  });

  const submit = (values: FormValues) => {
    startTransition(async () => {
      const response = await fetch("/api/tee-times", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...values,
          startsAt: new Date(values.startsAt).toISOString(),
        }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        toast.error(payload.error ?? "Could not create tee time");
        return;
      }

      toast.success("Tee time created");
      router.refresh();
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-[var(--font-display)] text-2xl">Create tee time</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-3" onSubmit={form.handleSubmit(submit)}>
          <input type="hidden" {...form.register("courseId")} />

          <div className="space-y-2">
            <Label htmlFor="startsAt">Starts at</Label>
            <Input id="startsAt" type="datetime-local" {...form.register("startsAt")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="price">Price</Label>
            <Input id="price" type="number" {...form.register("price", { valueAsNumber: true })} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="slots">Slots</Label>
            <Input id="slots" type="number" {...form.register("slots", { valueAsNumber: true })} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="source">Source</Label>
            <select
              id="source"
              className="h-11 rounded-2xl border border-[var(--border)] bg-[var(--input)] px-4 text-sm"
              {...form.register("source")}
            >
              <option value="public">Public</option>
              <option value="pro_shop">Pro Shop</option>
            </select>
          </div>

          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              "Create tee time"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
