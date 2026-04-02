import { NextResponse } from "next/server";
import { requireServerSession } from "@/server/auth-session";
import { toAppError } from "@/server/errors";
import {
  createBooking,
  listBookingsForUser,
  submitScorecard,
} from "@/server/services/bookings-service";
import {
  createBookingSchema,
  submitScorecardSchema,
} from "@/server/validation/booking";

export async function GET() {
  const session = await requireServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const bookings = await listBookingsForUser(session.user.id);
    return NextResponse.json({ data: bookings });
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
  const mode = body?.mode ?? "booking";

  try {
    if (mode === "scorecard") {
      const parsedScorecard = submitScorecardSchema.safeParse(body);
      if (!parsedScorecard.success) {
        return NextResponse.json(
          {
            error: "Invalid scorecard payload",
            details: parsedScorecard.error.flatten(),
          },
          { status: 400 },
        );
      }

      const scorecard = await submitScorecard({
        ...parsedScorecard.data,
        userId: session.user.id,
      });

      return NextResponse.json({ data: scorecard }, { status: 201 });
    }

    const parsedBooking = createBookingSchema.safeParse(body);
    if (!parsedBooking.success) {
      return NextResponse.json(
        {
          error: "Invalid booking payload",
          details: parsedBooking.error.flatten(),
        },
        { status: 400 },
      );
    }

    const booking = await createBooking({
      ...parsedBooking.data,
      userId: session.user.id,
    });

    return NextResponse.json({ data: booking }, { status: 201 });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}
