import { CalendarClock, Users2 } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

type TeeTimeCardProps = {
  teeTime: {
    id: string;
    startsAt: Date;
    price: string;
    slots: number;
    bookedSlots: number;
    status: "open" | "limited" | "full" | "closed";
    course: {
      id: string;
      name: string;
      city: string;
      state: string;
    };
  };
  onBook?: (teeTimeId: string) => void;
  bookHref?: string;
  disabled?: boolean;
};

export function TeeTimeCard({ teeTime, onBook, bookHref, disabled }: TeeTimeCardProps) {
  const available = Math.max(0, teeTime.slots - teeTime.bookedSlots);
  const statusVariant =
    teeTime.status === "open"
      ? "success"
      : teeTime.status === "limited"
        ? "warning"
        : "secondary";

  return (
    <Card className="border-[var(--border)]/70">
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-[var(--foreground)]">{teeTime.course.name}</h3>
          <Badge variant={statusVariant}>{teeTime.status}</Badge>
        </div>

        <div className="grid gap-2 text-sm text-[var(--muted-foreground)] sm:grid-cols-2">
          <div className="inline-flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[var(--primary)]" />
            {format(teeTime.startsAt, "EEE, MMM d • h:mm a")}
          </div>
          <div className="inline-flex items-center gap-2">
            <Users2 className="h-4 w-4 text-[var(--primary)]" />
            {available} spots left
          </div>
          <div>
            {teeTime.course.city}, {teeTime.course.state}
          </div>
          <div className="font-semibold text-[var(--foreground)]">{formatCurrency(Number(teeTime.price))}</div>
        </div>

        {bookHref ? (
          <Button asChild disabled={disabled || teeTime.status === "full" || teeTime.status === "closed"}>
            <Link href={bookHref}>Reserve tee time</Link>
          </Button>
        ) : (
          <Button
            onClick={() => onBook?.(teeTime.id)}
            disabled={disabled || teeTime.status === "full" || teeTime.status === "closed"}
          >
            Reserve tee time
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
