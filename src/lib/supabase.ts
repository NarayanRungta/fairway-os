import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

type WeatherSnapshot = {
  temperatureF: number;
  windMph: number;
  condition: string;
  updatedAt: string;
};

export async function getCourseWeatherSnapshot(courseSlug: string): Promise<WeatherSnapshot | null> {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    return null;
  }

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data, error } = await supabase
    .from("course_weather_snapshots")
    .select("temperature_f, wind_mph, condition, updated_at")
    .eq("course_slug", courseSlug)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    temperatureF: Number(data.temperature_f),
    windMph: Number(data.wind_mph),
    condition: String(data.condition),
    updatedAt: String(data.updated_at),
  };
}
