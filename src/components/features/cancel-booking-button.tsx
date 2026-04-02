"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CancelBookingButton({
  bookingId,
  disabled,
}: {
  bookingId: string;
  disabled?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <Button
      variant="outline"
      disabled={disabled || isPending}
      onClick={() => {
        startTransition(async () => {
          const response = await fetch("/api/bookings/cancel", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ bookingId }),
          });

          const payload = (await response.json()) as { error?: string };

          if (!response.ok) {
            toast.error(payload.error ?? "Could not cancel booking");
            return;
          }

          toast.success("Booking cancelled");
          router.refresh();
        });
      }}
    >
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
      Cancel booking
    </Button>
  );
}
