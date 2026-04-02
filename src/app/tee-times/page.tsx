import { parseISO } from "date-fns";
import { TeeTimeCard } from "@/components/features/tee-time-card";
import { SearchInput } from "@/components/features/search-input";
import { listCoursesWithStats, listPublicTeeTimes } from "@/server/services/courses-service";

export const metadata = {
  title: "Tee Times | Fairway OS",
};

export default async function TeeTimesPage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string; from?: string }>;
}) {
  const params = await searchParams;
  const courses = await listCoursesWithStats();
  const from = params.from ? parseISO(params.from) : undefined;

  const teeTimes = await listPublicTeeTimes({
    courseId: params.courseId,
    from,
    limit: 80,
  });

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Tee inventory</p>
        <h1 className="font-[var(--font-display)] text-5xl tracking-tight">Live tee times</h1>
        <p className="max-w-2xl text-[var(--muted-foreground)]">
          Reserve instantly across all active courses. Filter by course and date from URL params.
        </p>
        <SearchInput placeholder="Filter by URL params: ?courseId=..." queryKey="courseId" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {teeTimes.map((item) => (
          <TeeTimeCard key={item.id} teeTime={item} bookHref={`/courses/${item.course.slug}`} />
        ))}
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--card)] p-5">
        <h2 className="font-[var(--font-display)] text-2xl">Course IDs for API filtering</h2>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <div key={course.id} className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2">
              <p className="font-semibold">{course.name}</p>
              <p className="break-all text-xs text-[var(--muted-foreground)]">{course.id}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
