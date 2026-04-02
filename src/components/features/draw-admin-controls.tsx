"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function DrawAdminControls({
  drawId,
}: {
  drawId: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const run = (action: "simulate-random" | "simulate-algorithmic" | "publish") => {
    startTransition(async () => {
      if (action === "publish") {
        const response = await fetch("/api/admin/draws", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "publish", drawId }),
        });
        const payload = (await response.json()) as { error?: string };
        if (!response.ok) {
          toast.error(payload.error ?? "Could not publish draw");
          return;
        }
        toast.success("Draw published");
        router.refresh();
        return;
      }

      const logic = action === "simulate-random" ? "random" : "algorithmic";
      const response = await fetch("/api/admin/draws", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "simulate", drawId, logic }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(payload.error ?? "Could not simulate draw");
        return;
      }
      toast.success(`${logic} simulation complete`);
      router.refresh();
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-[var(--font-display)] text-2xl">Draw Controls</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2">
        <Button onClick={() => run("simulate-random")} disabled={isPending} variant="outline">
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Simulate (random)
        </Button>
        <Button onClick={() => run("simulate-algorithmic")} disabled={isPending} variant="outline">
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Simulate (algorithmic)
        </Button>
        <Button onClick={() => run("publish")} disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Publish draw
        </Button>
      </CardContent>
    </Card>
  );
}
