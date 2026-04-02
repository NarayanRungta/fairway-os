import { NextResponse } from "next/server";
import { requireServerSession } from "@/server/auth-session";
import { toAppError } from "@/server/errors";
import { donationSchema } from "@/server/validation/business";
import { db } from "@/db";
import { independentDonation } from "@/db/schema";

export async function POST(request: Request) {
  const session = await requireServerSession();
  const body = await request.json();
  const parsed = donationSchema.safeParse(body);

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
    const [data] = await db
      .insert(independentDonation)
      .values({
        id: crypto.randomUUID(),
        userId: session?.user.id ?? null,
        charityId: parsed.data.charityId,
        donorName: parsed.data.donorName ?? null,
        amount: parsed.data.amount.toFixed(2),
        message: parsed.data.message ?? null,
        status: "paid",
        createdAt: new Date(),
      })
      .returning();

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}
