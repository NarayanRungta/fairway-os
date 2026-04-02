import { NextResponse } from "next/server";
import { z } from "zod";
import { requireServerSession } from "@/server/auth-session";
import { toAppError } from "@/server/errors";
import {
  buildDrawEntriesFromLatestScores,
  computePrizePoolForDraw,
  ensureCurrentDraw,
  publishDraw,
  simulateDraw,
} from "@/server/services/draw-service";
import { drawPublishSchema, drawSimulateSchema } from "@/server/validation/business";

const ensureSchema = z.object({
  monthKey: z.string().min(7),
});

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
    if (action === "ensure") {
      const parsed = ensureSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: "Invalid payload",
            details: parsed.error.flatten(),
          },
          { status: 400 },
        );
      }

      const draw = await ensureCurrentDraw(parsed.data.monthKey);
      await computePrizePoolForDraw(draw.id);
      await buildDrawEntriesFromLatestScores(draw.id);
      return NextResponse.json({ data: draw });
    }

    if (action === "simulate") {
      const parsed = drawSimulateSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: "Invalid payload",
            details: parsed.error.flatten(),
          },
          { status: 400 },
        );
      }
      const data = await simulateDraw(parsed.data.drawId, parsed.data.logic);
      return NextResponse.json({ data });
    }

    if (action === "publish") {
      const parsed = drawPublishSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error: "Invalid payload",
            details: parsed.error.flatten(),
          },
          { status: 400 },
        );
      }
      const data = await publishDraw(parsed.data.drawId);
      return NextResponse.json({ data });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}
