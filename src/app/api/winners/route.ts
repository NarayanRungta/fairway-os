import { NextResponse } from "next/server";
import { z } from "zod";
import { requireServerSession } from "@/server/auth-session";
import { toAppError } from "@/server/errors";
import {
  listWinners,
  submitWinnerProof,
} from "@/server/services/draw-service";
import {
  winnerProofSubmitSchema,
} from "@/server/validation/business";

const querySchema = z.object({
  status: z.enum(["pending", "approved", "rejected"]).optional(),
  payout: z.enum(["pending", "paid"]).optional(),
});

export async function GET(request: Request) {
  const session = await requireServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    status: url.searchParams.get("status") ?? undefined,
    payout: url.searchParams.get("payout") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid query",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  try {
    const data = await listWinners(parsed.data);
    return NextResponse.json({ data });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}

export async function POST(request: Request) {
  const session = await requireServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const action = body?.action as string | undefined;

  try {
    if (action === "submit-proof") {
      const parsed = winnerProofSubmitSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: "Invalid payload",
            details: parsed.error.flatten(),
          },
          { status: 400 },
        );
      }
      const data = await submitWinnerProof({
        userId: session.user.id,
        winnerId: parsed.data.winnerId,
        proofImageData: parsed.data.proofImageData,
      });
      return NextResponse.json({ data });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}
