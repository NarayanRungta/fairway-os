import { NextResponse } from "next/server";
import { requireServerSession } from "@/server/auth-session";
import { toAppError } from "@/server/errors";
import { markWinnerPayout, verifyWinnerProof } from "@/server/services/draw-service";
import { winnerPayoutSchema, winnerVerifySchema } from "@/server/validation/business";

export async function POST(request: Request) {
  const session = await requireServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const action = body?.action as string | undefined;

  try {
    if (action === "verify") {
      const parsed = winnerVerifySchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: "Invalid payload",
            details: parsed.error.flatten(),
          },
          { status: 400 },
        );
      }

      const data = await verifyWinnerProof({
        winnerId: parsed.data.winnerId,
        approve: parsed.data.approve,
        notes: parsed.data.notes,
        adminId: session.user.id,
      });

      return NextResponse.json({ data });
    }

    if (action === "mark-paid") {
      const parsed = winnerPayoutSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: "Invalid payload",
            details: parsed.error.flatten(),
          },
          { status: 400 },
        );
      }

      const data = await markWinnerPayout(parsed.data.winnerId);
      return NextResponse.json({ data });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}
