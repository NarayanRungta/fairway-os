"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Plan = {
  id: string;
  name: string;
  interval: "monthly" | "yearly";
  price: string;
  discountPercent: number;
};

type Charity = {
  id: string;
  name: string;
};

type Subscription = {
  id: string;
  status: "pending" | "active" | "cancelled" | "lapsed" | "inactive";
  renewsAt: string | Date | null;
  charityPercent: number;
  plan: {
    id: string;
    name: string;
    interval: "monthly" | "yearly";
    price: string;
  };
  charity: {
    id: string;
    name: string;
  };
};

export function SubscriptionManager({
  plans,
  charities,
  current,
}: {
  plans: Plan[];
  charities: Charity[];
  current: Subscription | null;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const subscribe = (planId: string, charityId: string, charityPercent: number) => {
    startTransition(async () => {
      const response = await fetch("/api/subscriptions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ planId, charityId, charityPercent }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(payload.error ?? "Could not start subscription");
        return;
      }

      toast.success("Subscription activated");
      router.refresh();
    });
  };

  const cancel = () => {
    if (!current) return;
    startTransition(async () => {
      const response = await fetch(`/api/subscriptions?id=${current.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(payload.error ?? "Could not cancel subscription");
        return;
      }
      toast.success("Subscription cancelled");
      router.refresh();
    });
  };

  const defaultCharity = charities[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-[var(--font-display)] text-3xl">Subscription</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {current ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">
                {current.plan.name} • {current.plan.interval}
              </p>
              <Badge variant={current.status === "active" ? "success" : "secondary"}>{current.status}</Badge>
            </div>
            <p className="text-sm text-[var(--muted-foreground)]">
              Charity: {current.charity.name} • {current.charityPercent}%
            </p>
            {current.renewsAt ? (
              <p className="text-xs text-[var(--muted-foreground)]">Renews: {new Date(current.renewsAt).toLocaleDateString()}</p>
            ) : null}
            <Button variant="outline" className="mt-3" onClick={cancel} disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Cancel
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {plans.map((plan) => (
              <div key={plan.id} className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                <p className="font-semibold">{plan.name}</p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  ${plan.price} / {plan.interval}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">Discount: {plan.discountPercent}%</p>
                <Button
                  className="mt-3"
                  disabled={isPending || !defaultCharity}
                  onClick={() => defaultCharity && subscribe(plan.id, defaultCharity.id, 10)}
                >
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Subscribe now
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
