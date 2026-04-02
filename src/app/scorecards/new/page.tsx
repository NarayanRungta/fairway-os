import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ScorecardForm } from "@/components/features/scorecard-form";
import { Card, CardContent } from "@/components/ui/card";
import { getServerSession } from "@/server/auth-session";
import { db } from "@/db";
import { golfCourse, teeBooking } from "@/db/schema";

export const metadata = {
  title: "Submit Scorecard | Fairway OS",
};

export default async function NewScorecardPage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string; bookingId?: string }>;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in?next=/scorecards/new");
  }

  const params = await searchParams;

  let courseId = params.courseId;

  if (!courseId && params.bookingId) {
    const booking = await db.query.teeBooking.findFirst({
      where: and(eq(teeBooking.id, params.bookingId), eq(teeBooking.userId, session.user.id)),
      columns: {
        id: true,
      },
      with: {
        teeTime: {
          columns: {
            courseId: true,
          },
        },
      },
    });

    courseId = booking?.teeTime?.courseId;
  }

  if (!courseId) {
    redirect("/bookings");
  }

  const course = await db.query.golfCourse.findFirst({
    where: eq(golfCourse.id, courseId),
    columns: {
      id: true,
      name: true,
      par: true,
      city: true,
      state: true,
    },
  });

  if (!course) {
    redirect("/bookings");
  }

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <Card>
        <CardContent className="space-y-2 p-6">
          <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Round details</p>
          <h1 className="font-[var(--font-display)] text-4xl">{course.name}</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            {course.city}, {course.state} • Par {course.par}
          </p>
        </CardContent>
      </Card>

      <ScorecardForm courseId={course.id} bookingId={params.bookingId} coursePar={course.par} />
    </div>
  );
}
