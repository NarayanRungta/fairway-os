import Image from "next/image";
import Link from "next/link";
import { MapPin, Trees } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

type CourseCardProps = {
  course: {
    slug: string;
    name: string;
    city: string;
    state: string;
    heroImage: string;
    description: string;
    yardage: number;
    slope: number;
    par: number;
    upcomingTeeTimes?: number;
    minPrice?: number | null;
  };
};

export function CourseCard({ course }: CourseCardProps) {
  return (
    <Card className="group overflow-hidden border-[var(--border)]/70">
      <div className="relative h-48 overflow-hidden">
        <Image
          src={course.heroImage}
          alt={course.name}
          fill
          className="object-cover transition duration-500 group-hover:scale-105"
          sizes="(max-width: 1024px) 100vw, 33vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent" />
        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
          <Badge variant="secondary" className="bg-white/90 text-[#1c2b24]">
            Par {course.par}
          </Badge>
          <Badge className="bg-[#1f8f53] text-white">
            {course.minPrice ? `From ${formatCurrency(course.minPrice)}` : "Pricing soon"}
          </Badge>
        </div>
      </div>
      <CardHeader className="space-y-2">
        <CardTitle className="font-[var(--font-display)] text-2xl">{course.name}</CardTitle>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted-foreground)]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {course.city}, {course.state}
          </span>
          <span className="inline-flex items-center gap-1">
            <Trees className="h-3.5 w-3.5" />
            {course.yardage.toLocaleString()} yds • Slope {course.slope}
          </span>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="line-clamp-2 text-sm text-[var(--muted-foreground)]">{course.description}</p>
      </CardContent>
      <CardFooter className="justify-between">
        <p className="text-xs font-semibold text-[var(--muted-foreground)]">
          {course.upcomingTeeTimes ?? 0} available tee windows
        </p>
        <Button asChild>
          <Link href={`/courses/${course.slug}`}>View course</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
