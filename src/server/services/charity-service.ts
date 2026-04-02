import { and, asc, desc, eq, ilike } from "drizzle-orm";
import { db } from "@/db";
import { charity, charityEvent } from "@/db/schema";
import { AppError } from "@/server/errors";

export async function listCharities(filters?: { search?: string; featuredOnly?: boolean }) {
  return db.query.charity.findMany({
    where: and(
      filters?.search ? ilike(charity.name, `%${filters.search}%`) : undefined,
      filters?.featuredOnly ? eq(charity.isFeatured, true) : undefined,
    ),
    with: {
      events: {
        orderBy: [asc(charityEvent.eventDate)],
        limit: 4,
      },
    },
    orderBy: [desc(charity.isFeatured), asc(charity.name)],
  });
}

export async function getCharityBySlug(slug: string) {
  return db.query.charity.findFirst({
    where: eq(charity.slug, slug),
    with: {
      events: {
        orderBy: [asc(charityEvent.eventDate)],
      },
    },
  });
}

export async function upsertCharity(input: {
  id?: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  imageUrl: string;
  websiteUrl?: string | null;
  country: string;
  isFeatured: boolean;
}) {
  if (input.id) {
    const [updated] = await db
      .update(charity)
      .set({
        slug: input.slug,
        name: input.name,
        shortDescription: input.shortDescription,
        description: input.description,
        imageUrl: input.imageUrl,
        websiteUrl: input.websiteUrl ?? null,
        country: input.country,
        isFeatured: input.isFeatured,
        updatedAt: new Date(),
      })
      .where(eq(charity.id, input.id))
      .returning();

    if (!updated) {
      throw new AppError("Charity not found", 404, "CHARITY_NOT_FOUND");
    }

    return updated;
  }

  const [created] = await db
    .insert(charity)
    .values({
      id: crypto.randomUUID(),
      slug: input.slug,
      name: input.name,
      shortDescription: input.shortDescription,
      description: input.description,
      imageUrl: input.imageUrl,
      websiteUrl: input.websiteUrl ?? null,
      country: input.country,
      isFeatured: input.isFeatured,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  return created;
}

export async function deleteCharity(charityId: string) {
  const [deleted] = await db.delete(charity).where(eq(charity.id, charityId)).returning({ id: charity.id });
  if (!deleted) {
    throw new AppError("Charity not found", 404, "CHARITY_NOT_FOUND");
  }
}

export async function upsertCharityEvent(input: {
  id?: string;
  charityId: string;
  title: string;
  description: string;
  location: string;
  eventDate: Date;
}) {
  if (input.id) {
    const [updated] = await db
      .update(charityEvent)
      .set({
        title: input.title,
        description: input.description,
        location: input.location,
        eventDate: input.eventDate,
        updatedAt: new Date(),
      })
      .where(eq(charityEvent.id, input.id))
      .returning();

    if (!updated) {
      throw new AppError("Charity event not found", 404, "CHARITY_EVENT_NOT_FOUND");
    }

    return updated;
  }

  const [created] = await db
    .insert(charityEvent)
    .values({
      id: crypto.randomUUID(),
      charityId: input.charityId,
      title: input.title,
      description: input.description,
      location: input.location,
      eventDate: input.eventDate,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  return created;
}
