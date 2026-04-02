"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function WinnerAdminActions({
  winnerId,
  proofStatus,
  payoutStatus,
}: {
  winnerId: string;
  proofStatus: "not_submitted" | "pending" | "approved" | "rejected";
  payoutStatus: "pending" | "paid";
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const verify = (approve: boolean) => {
    startTransition(async () => {
      const response = await fetch("/api/admin/winners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", winnerId, approve }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(payload.error ?? "Could not update proof status");
        return;
      }
      toast.success(approve ? "Winner approved" : "Winner rejected");
      router.refresh();
    });
  };

  const markPaid = () => {
    startTransition(async () => {
      const response = await fetch("/api/admin/winners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark-paid", winnerId }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(payload.error ?? "Could not mark payout");
        return;
      }
      toast.success("Winner marked as paid");
      router.refresh();
    });
  };

  return (
    <div className="flex flex-wrap gap-2">
      {proofStatus === "pending" ? (
        <>
          <Button size="sm" variant="outline" onClick={() => verify(true)} disabled={isPending}>
            {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            Approve
          </Button>
          <Button size="sm" variant="outline" onClick={() => verify(false)} disabled={isPending}>
            {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            Reject
          </Button>
        </>
      ) : null}

      {proofStatus === "approved" && payoutStatus === "pending" ? (
        <Button size="sm" onClick={markPaid} disabled={isPending}>
          {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
          Mark paid
        </Button>
      ) : null}
    </div>
  );
}
