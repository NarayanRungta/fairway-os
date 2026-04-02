"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PlayCircle, Radio, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AdminPoolControls({
  poolId,
  poolStatus,
}: {
  poolId: string;
  poolStatus: "scheduled" | "live" | "closed";
}) {
  const router = useRouter();
  const [isTicking, startTickTransition] = useTransition();
  const [isStatusPending, startStatusTransition] = useTransition();

  const setStatus = (status: "scheduled" | "live" | "closed") => {
    startStatusTransition(async () => {
      const response = await fetch("/api/admin/pool/status", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          poolId,
          status,
        }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(payload.error ?? "Could not update pool status");
        return;
      }

      toast.success(`Pool status set to ${status}`);
      router.refresh();
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-[var(--font-display)] text-2xl">Pool Controls</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={poolStatus === "scheduled" ? "default" : "outline"}
            onClick={() => setStatus("scheduled")}
            disabled={isStatusPending}
          >
            <Square className="h-4 w-4" />
            Scheduled
          </Button>
          <Button
            type="button"
            variant={poolStatus === "live" ? "default" : "outline"}
            onClick={() => setStatus("live")}
            disabled={isStatusPending}
          >
            <Radio className="h-4 w-4" />
            Live
          </Button>
          <Button
            type="button"
            variant={poolStatus === "closed" ? "default" : "outline"}
            onClick={() => setStatus("closed")}
            disabled={isStatusPending}
          >
            <Square className="h-4 w-4" />
            Closed
          </Button>
        </div>

        <Button
          type="button"
          className="w-full"
          onClick={() => {
            startTickTransition(async () => {
              const response = await fetch("/api/admin/pool/simulate", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ poolId }),
              });

              const payload = (await response.json()) as { error?: string };
              if (!response.ok) {
                toast.error(payload.error ?? "Simulation tick failed");
                return;
              }

              toast.success("Weekly pool tick simulated");
              router.refresh();
            });
          }}
          disabled={isTicking}
        >
          {isTicking ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Simulating...
            </>
          ) : (
            <>
              <PlayCircle className="h-4 w-4" />
              Run simulation tick
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
