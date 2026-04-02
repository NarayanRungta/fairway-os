import { CourseCard } from "@/components/features/course-card";
import { SearchInput } from "@/components/features/search-input";
import { listCoursesWithStats } from "@/server/services/courses-service";

export const metadata = {
  title: "Courses | Fairway OS",
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const courses = await listCoursesWithStats({ search: params.q });

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <p className="text-xs uppercase tracking-[0.08em] text-[var(--muted-foreground)]">Course directory</p>
        <h1 className="font-[var(--font-display)] text-5xl tracking-tight">Find your next round</h1>
        <p className="max-w-2xl text-[var(--muted-foreground)]">
          Browse championship and local layouts with live tee windows and transparent pricing.
        </p>
        <SearchInput placeholder="Search courses by name" />
      </section>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {courses.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
      </section>
    </div>
  );
}
