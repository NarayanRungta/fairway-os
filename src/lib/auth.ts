import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import { env } from "@/lib/env";
import * as schema from "@/db/schema";

export const auth = betterAuth({
  appName: env.APP_NAME,
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  socialProviders: env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
          prompt: "select_account",
        },
      }
    : undefined,
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "player",
      },
      handicap: {
        type: "string",
        required: false,
      },
      homeCourseId: {
        type: "string",
        required: false,
      },
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  rateLimit: {
    enabled: true,
    max: 120,
    window: 60,
    storage: "database",
  },
  advanced: {
    database: {
      generateId: () => crypto.randomUUID(),
    },
  },
  plugins: [nextCookies()],
  trustedOrigins: (request) => {
    if (env.NODE_ENV !== "development") {
      return [];
    }

    const origin = request?.headers.get("origin") ?? undefined;
    const host = request?.headers.get("host") ?? undefined;
    const proto = request?.headers.get("x-forwarded-proto") ?? "http";
    const inferredOrigin = host ? `${proto}://${host}` : undefined;

    return [
      env.BETTER_AUTH_URL,
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:3001",
      "http://127.0.0.1:3001",
      origin,
      inferredOrigin,
    ].filter((value): value is string => Boolean(value));
  },
  logger: {
    disabled: env.NODE_ENV === "production",
  },
  experimental: {
    joins: true,
  },
});
