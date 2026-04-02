import Link from "next/link";
import Image from "next/image";
import { listCharities } from "@/server/services/charity-service";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Charities | Fairway OS",
};

export default async function CharitiesPage() {
  const charities = await listCharities();

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Impact directory</p>
        <h1 className="font-[var(--font-display)] text-5xl tracking-tight">Choose your charity impact</h1>
        <p className="max-w-3xl text-[var(--muted-foreground)]">
          Every subscription contributes to a cause. Explore charities, their missions, and upcoming events.
        </p>
      </section>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {charities.map((item) => (
          <Card key={item.id} className="overflow-hidden">
            <div className="relative h-48">
              <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 33vw" />
              <div className="absolute left-3 top-3">
                {item.isFeatured ? <Badge variant="success">Featured</Badge> : null}
              </div>
            </div>
            <CardContent className="space-y-3 p-5">
              <h2 className="font-[var(--font-display)] text-2xl">{item.name}</h2>
              <p className="text-sm text-[var(--muted-foreground)]">{item.shortDescription}</p>
              <div className="space-y-1 text-xs text-[var(--muted-foreground)]">
                {item.events.slice(0, 2).map((event) => (
                  <p key={event.id}>• {event.title}</p>
                ))}
              </div>
              <Button variant="outline" asChild>
                <Link href={`/charities/${item.slug}`}>View profile</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}
