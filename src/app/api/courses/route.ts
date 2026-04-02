import { NextResponse } from "next/server";
import { z } from "zod";
import { listCoursesWithStats } from "@/server/services/courses-service";
import { toAppError } from "@/server/errors";

const querySchema = z.object({
  search: z.string().max(100).optional(),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    search: url.searchParams.get("search") ?? undefined,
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
    const data = await listCoursesWithStats(parsed.data);
    return NextResponse.json({ data });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}
