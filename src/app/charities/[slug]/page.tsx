import { notFound } from "next/navigation";
import Image from "next/image";
import { format } from "date-fns";
import { getCharityBySlug } from "@/server/services/charity-service";
import { Card, CardContent } from "@/components/ui/card";
import { DonationForm } from "@/components/features/donation-form";

export default async function CharityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const charity = await getCharityBySlug(slug);

  if (!charity) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <div className="relative h-72 overflow-hidden rounded-3xl">
            <Image src={charity.imageUrl} alt={charity.name} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 55vw" />
          </div>
          <h1 className="font-[var(--font-display)] text-5xl tracking-tight">{charity.name}</h1>
          <p className="text-[var(--muted-foreground)]">{charity.description}</p>
        </div>

        <DonationForm charityId={charity.id} charityName={charity.name} />
      </section>

      <section>
        <Card>
          <CardContent className="space-y-3 p-6">
            <h2 className="font-[var(--font-display)] text-3xl">Upcoming events</h2>
            {charity.events.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {charity.events.map((event) => (
                  <div key={event.id} className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <p className="font-semibold">{event.title}</p>
                    <p className="text-sm text-[var(--muted-foreground)]">{event.description}</p>
                    <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                      {format(event.eventDate, "EEE, MMM d, yyyy")} • {event.location}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--muted-foreground)]">No upcoming events at the moment.</p>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
