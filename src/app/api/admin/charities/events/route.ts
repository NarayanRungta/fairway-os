import { NextResponse } from "next/server";
import { requireServerSession } from "@/server/auth-session";
import { toAppError } from "@/server/errors";
import { upsertCharityEvent } from "@/server/services/charity-service";
import { charityEventUpsertSchema } from "@/server/validation/business";

export async function POST(request: Request) {
  const session = await requireServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = charityEventUpsertSchema.safeParse(body);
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
    const data = await upsertCharityEvent(parsed.data);
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}
