"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type CharityOption = {
  id: string;
  name: string;
  slug: string;
  isFeatured: boolean;
};

export function AdminCharityManager({ charities }: { charities: CharityOption[] }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const firstCharityId = useMemo(() => charities[0]?.id ?? "", [charities]);

  const [charityForm, setCharityForm] = useState({
    slug: "",
    name: "",
    shortDescription: "",
    description: "",
    imageUrl: "https://images.pexels.com/photos/1325735/pexels-photo-1325735.jpeg?auto=compress&cs=tinysrgb&w=1400",
    websiteUrl: "",
    country: "IN",
    isFeatured: false,
  });

  const [eventForm, setEventForm] = useState({
    charityId: firstCharityId,
    title: "",
    description: "",
    location: "",
    eventDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString().slice(0, 16),
  });

  const createCharity = () => {
    startTransition(async () => {
      const response = await fetch("/api/charities", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(charityForm),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(payload.error ?? "Could not create charity");
        return;
      }

      toast.success("Charity saved");
      setCharityForm((prev) => ({
        ...prev,
        slug: "",
        name: "",
        shortDescription: "",
        description: "",
      }));
      router.refresh();
    });
  };

  const createEvent = () => {
    if (!eventForm.charityId) {
      toast.error("Select a charity first");
      return;
    }

    startTransition(async () => {
      const response = await fetch("/api/admin/charities/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          charityId: eventForm.charityId,
          title: eventForm.title,
          description: eventForm.description,
          location: eventForm.location,
          eventDate: new Date(eventForm.eventDate).toISOString(),
        }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(payload.error ?? "Could not create event");
        return;
      }

      toast.success("Charity event saved");
      setEventForm((prev) => ({
        ...prev,
        title: "",
        description: "",
        location: "",
      }));
      router.refresh();
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-[var(--font-display)] text-3xl">Charity management</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
          <p className="text-sm font-semibold">Create charity</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="charity-slug">Slug</Label>
              <Input
                id="charity-slug"
                value={charityForm.slug}
                onChange={(event) => setCharityForm((prev) => ({ ...prev, slug: event.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="charity-name">Name</Label>
              <Input
                id="charity-name"
                value={charityForm.name}
                onChange={(event) => setCharityForm((prev) => ({ ...prev, name: event.target.value }))}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="charity-short">Short description</Label>
              <Input
                id="charity-short"
                value={charityForm.shortDescription}
                onChange={(event) => setCharityForm((prev) => ({ ...prev, shortDescription: event.target.value }))}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="charity-desc">Description</Label>
              <Textarea
                id="charity-desc"
                value={charityForm.description}
                onChange={(event) => setCharityForm((prev) => ({ ...prev, description: event.target.value }))}
              />
            </div>
          </div>

          <Button type="button" onClick={createCharity} disabled={isPending}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save charity
          </Button>
        </div>

        <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4">
          <p className="text-sm font-semibold">Create event</p>

          <div className="space-y-1">
            <Label htmlFor="event-charity">Charity</Label>
            <select
              id="event-charity"
              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-sm"
              value={eventForm.charityId}
              onChange={(event) => setEventForm((prev) => ({ ...prev, charityId: event.target.value }))}
            >
              <option value="">Select charity</option>
              {charities.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="event-title">Title</Label>
              <Input
                id="event-title"
                value={eventForm.title}
                onChange={(event) => setEventForm((prev) => ({ ...prev, title: event.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="event-location">Location</Label>
              <Input
                id="event-location"
                value={eventForm.location}
                onChange={(event) => setEventForm((prev) => ({ ...prev, location: event.target.value }))}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="event-description">Description</Label>
              <Textarea
                id="event-description"
                value={eventForm.description}
                onChange={(event) => setEventForm((prev) => ({ ...prev, description: event.target.value }))}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="event-date">Event date</Label>
              <Input
                id="event-date"
                type="datetime-local"
                value={eventForm.eventDate}
                onChange={(event) => setEventForm((prev) => ({ ...prev, eventDate: event.target.value }))}
              />
            </div>
          </div>

          <Button type="button" onClick={createEvent} disabled={isPending}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save event
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
