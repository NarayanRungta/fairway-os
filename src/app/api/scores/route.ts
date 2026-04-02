import { NextResponse } from "next/server";
import { requireServerSession } from "@/server/auth-session";
import { toAppError } from "@/server/errors";
import {
  listStablefordScores,
  upsertStablefordScore,
} from "@/server/services/subscription-service";
import { stablefordScoreSchema } from "@/server/validation/business";

export async function GET() {
  const session = await requireServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await listStablefordScores(session.user.id);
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
  const parsed = stablefordScoreSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid payload",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  try {
    const data = await upsertStablefordScore({
      userId: session.user.id,
      score: parsed.data.score,
      playedAt: parsed.data.playedAt,
    });
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}
