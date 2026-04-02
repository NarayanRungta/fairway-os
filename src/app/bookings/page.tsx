import { redirect } from "next/navigation";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CancelBookingButton } from "@/components/features/cancel-booking-button";
import { getServerSession } from "@/server/auth-session";
import { listBookingsForUser } from "@/server/services/bookings-service";
import { formatCurrency } from "@/lib/utils";

export const metadata = {
  title: "Bookings | Fairway OS",
};

export default async function BookingsPage() {
  const session = await getServerSession();

  if (!session) {
    redirect("/sign-in?next=/bookings");
  }

  const bookings = await listBookingsForUser(session.user.id);

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Player bookings</p>
        <h1 className="font-[var(--font-display)] text-5xl tracking-tight">Your tee reservations</h1>
        <p className="max-w-2xl text-[var(--muted-foreground)]">
          Manage upcoming rounds and cancel when plans change.
        </p>
      </section>

      <section className="space-y-4">
        {bookings.map((booking) => (
          <Card key={booking.id}>
            <CardContent className="space-y-4 p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-[var(--font-display)] text-2xl">{booking.teeTime.course.name}</p>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    {booking.teeTime.course.city}, {booking.teeTime.course.state}
                  </p>
                </div>
                <Badge variant={booking.status === "cancelled" ? "secondary" : "success"}>{booking.status}</Badge>
              </div>

              <div className="grid gap-2 text-sm text-[var(--muted-foreground)] sm:grid-cols-2 lg:grid-cols-4">
                <p>{format(booking.teeTime.startsAt, "EEE, MMM d")}</p>
                <p>{format(booking.teeTime.startsAt, "h:mm a")}</p>
                <p>{booking.players} player(s)</p>
                <p className="font-semibold text-[var(--foreground)]">
                  {formatCurrency(Number(booking.teeTime.price))}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" asChild>
                  <a href={`/scorecards/new?courseId=${booking.teeTime.courseId}&bookingId=${booking.id}`}>
                    Submit score
                  </a>
                </Button>
                <CancelBookingButton bookingId={booking.id} disabled={booking.status === "cancelled"} />
              </div>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}
