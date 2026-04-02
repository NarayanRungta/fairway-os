"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type PoolPick = {
  id: string;
  pickLabel: string;
  liveScoreToPar: number;
  thruHoles: number;
  status: "pending" | "active" | "cut" | "finished";
  course: {
    id: string;
    name: string;
    city: string;
    state: string;
  };
};

type PoolParticipant = {
  id: string;
  rank: number;
  totalScoreToPar: number;
  totalStrokes: number;
  earnings: string;
  user: {
    id: string;
    name: string;
    handicap?: string | null;
  };
  picks: PoolPick[];
};

type PoolPayload = {
  pool: {
    id: string;
    title: string;
    slug: string;
    status: "scheduled" | "live" | "closed";
    weekLabel: string;
    startsAt: string | Date;
    endsAt: string | Date;
    entryFee: string;
    totalPot: string;
    updatedAt: string | Date;
  };
  participants: PoolParticipant[];
};

export function WeeklyPoolBoard({
  initial,
  pollMs = 8000,
}: {
  initial: PoolPayload;
  pollMs?: number;
}) {
  const [data, setData] = useState<PoolPayload>(initial);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const load = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch(`/api/pool?slug=${data.pool.slug}`, {
        cache: "no-store",
      });

      if (!response.ok) {
        return;
      }

      const payload = (await response.json()) as { data: PoolPayload };
      if (payload.data) {
        setData(payload.data);
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [data.pool.slug]);

  useEffect(() => {
    const timer = setInterval(() => {
      void load();
    }, pollMs);

    return () => clearInterval(timer);
  }, [load, pollMs]);

  const sorted = useMemo(
    () => [...data.participants].sort((a, b) => a.rank - b.rank),
    [data.participants],
  );

  const endsAt = new Date(data.pool.endsAt);
  const updatedAt = new Date(data.pool.updatedAt);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">{data.pool.weekLabel}</p>
          <CardTitle className="font-[var(--font-display)] text-3xl">{data.pool.title}</CardTitle>
          <p className="text-xs text-[var(--muted-foreground)]">
            Ends {format(endsAt, "EEE, MMM d • h:mm a")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={data.pool.status === "live" ? "success" : "secondary"}>{data.pool.status}</Badge>
          <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <PoolStat label="Entry fee" value={`$${data.pool.entryFee}`} />
          <PoolStat label="Total pot" value={`$${data.pool.totalPot}`} />
          <PoolStat label="Players" value={String(sorted.length)} />
          <PoolStat label="Last tick" value={format(updatedAt, "h:mm:ss a")} />
        </div>

        <div className="space-y-2">
          {sorted.map((participant) => (
            <div
              key={participant.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    #{participant.rank} {participant.user.name}
                  </p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {participant.totalScoreToPar > 0
                      ? `+${participant.totalScoreToPar}`
                      : participant.totalScoreToPar}{" "}
                    to par • {participant.totalStrokes} strokes
                  </p>
                </div>
                <Badge variant="secondary">${participant.earnings}</Badge>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {participant.picks.map((pick) => (
                  <div key={pick.id} className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs">
                    <p className="font-semibold">{pick.pickLabel}</p>
                    <p className="text-[var(--muted-foreground)]">{pick.course.name}</p>
                    <p>
                      {pick.liveScoreToPar > 0 ? `+${pick.liveScoreToPar}` : pick.liveScoreToPar} • thru {pick.thruHoles}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function PoolStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2">
      <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}
