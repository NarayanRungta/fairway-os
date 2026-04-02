import { NextResponse } from "next/server";
import { z } from "zod";
import { requireServerSession } from "@/server/auth-session";
import { toAppError } from "@/server/errors";
import {
  buildDrawEntriesFromLatestScores,
  computePrizePoolForDraw,
  ensureCurrentDraw,
  getDrawByMonth,
  listDraws,
  publishDraw,
  simulateDraw,
} from "@/server/services/draw-service";
import { drawPublishSchema, drawSimulateSchema } from "@/server/validation/business";

const querySchema = z.object({
  monthKey: z.string().optional(),
  action: z.enum(["list", "ensure"]).optional(),
});

function monthKeyFromDate(date = new Date()) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    monthKey: url.searchParams.get("monthKey") ?? undefined,
    action: url.searchParams.get("action") ?? undefined,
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
    if (parsed.data.action === "list") {
      const data = await listDraws(12);
      return NextResponse.json({ data });
    }

    const key = parsed.data.monthKey ?? monthKeyFromDate();
    const ensured = await ensureCurrentDraw(key);
    await computePrizePoolForDraw(ensured.id);
    await buildDrawEntriesFromLatestScores(ensured.id);

    const data = await getDrawByMonth(key);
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

  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const action = body?.action as string | undefined;

  try {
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
