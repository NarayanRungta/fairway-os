import { NextResponse } from "next/server";
import { z } from "zod";
import { requireServerSession } from "@/server/auth-session";
import { toAppError } from "@/server/errors";
import { simulatePoolTick } from "@/server/services/pool-service";

const schema = z.object({
  poolId: z.string().min(1),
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
  const parsed = schema.safeParse(body);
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
    await simulatePoolTick(parsed.data.poolId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}
