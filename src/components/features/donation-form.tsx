"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  donorName: z.string().max(120).optional(),
  amount: z.number().positive().max(100000),
  message: z.string().max(500).optional(),
});

type FormValues = z.infer<typeof schema>;

export function DonationForm({
  charityId,
  charityName,
}: {
  charityId: string;
  charityName: string;
}) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      donorName: "",
      amount: 25,
      message: "",
    },
  });

  const submit = (values: FormValues) => {
    startTransition(async () => {
      const response = await fetch("/api/donations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          charityId,
          ...values,
        }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(payload.error ?? "Could not submit donation");
        return;
      }

      toast.success(`Donation submitted to ${charityName}`);
      form.reset({ donorName: "", amount: 25, message: "" });
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-[var(--font-display)] text-3xl">Donate directly</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={form.handleSubmit(submit)}>
          <div className="space-y-2">
            <Label htmlFor="donorName">Name (optional)</Label>
            <Input id="donorName" {...form.register("donorName")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <Input id="amount" type="number" {...form.register("amount", { valueAsNumber: true })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea id="message" {...form.register("message")} />
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Donating...
              </>
            ) : (
              "Donate now"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
