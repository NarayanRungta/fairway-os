import { NextResponse } from "next/server";
import { getLiveWeeklyPool } from "@/server/services/pool-service";
import { toAppError } from "@/server/errors";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const slug = url.searchParams.get("slug") ?? undefined;
    const data = await getLiveWeeklyPool(slug);

    if (!data) {
      return NextResponse.json({ error: "Pool not found" }, { status: 404 });
    }

    return NextResponse.json({ data });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}
