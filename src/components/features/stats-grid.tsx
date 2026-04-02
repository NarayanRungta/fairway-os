import { ArrowDownCircle, ArrowUpCircle, CalendarCheck2, CircleGauge } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

type StatsGridProps = {
  items: {
    title: string;
    value: string;
    hint?: string;
    trend?: "up" | "down" | "neutral";
  }[];
};

export function StatsGrid({ items }: StatsGridProps) {
  const icon = (trend?: "up" | "down" | "neutral") => {
    if (trend === "up") return <ArrowUpCircle className="h-4 w-4 text-[#1e8f53]" />;
    if (trend === "down") return <ArrowDownCircle className="h-4 w-4 text-[#b85434]" />;
    return <CircleGauge className="h-4 w-4 text-[var(--primary)]" />;
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <Card key={item.title} className="border-[var(--border)]/70">
          <CardContent className="space-y-3 p-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted-foreground)]">
              {icon(item.trend)}
              {item.title}
            </div>
            <p className="font-[var(--font-display)] text-4xl leading-none">{item.value}</p>
            <p className="inline-flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
              <CalendarCheck2 className="h-3.5 w-3.5" />
              {item.hint ?? "Updated in real time"}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
