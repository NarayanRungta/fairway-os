import { NextResponse } from "next/server";
import { z } from "zod";
import { requireServerSession } from "@/server/auth-session";
import { toAppError } from "@/server/errors";
import {
  deleteCharity,
  listCharities,
  upsertCharity,
} from "@/server/services/charity-service";
import { charityUpsertSchema } from "@/server/validation/business";

const querySchema = z.object({
  search: z.string().optional(),
  featured: z
    .string()
    .transform((value) => value === "1" || value.toLowerCase() === "true")
    .optional(),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    search: url.searchParams.get("search") ?? undefined,
    featured: url.searchParams.get("featured") ?? undefined,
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
    const data = await listCharities({
      search: parsed.data.search,
      featuredOnly: parsed.data.featured,
    });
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
  const parsed = charityUpsertSchema.safeParse(body);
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
    const data = await upsertCharity(parsed.data);
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}

export async function DELETE(request: Request) {
  const session = await requireServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const charityId = url.searchParams.get("id");
  if (!charityId) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  try {
    await deleteCharity(charityId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const appError = toAppError(error);
    return NextResponse.json({ error: appError.message, code: appError.code }, { status: appError.status });
  }
}
