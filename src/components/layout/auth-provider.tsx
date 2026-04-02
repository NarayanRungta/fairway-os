"use client";

import { createContext, useContext, useMemo } from "react";
import { authClient, useSession } from "@/lib/auth-client";

type AppSession = (typeof authClient)["$Infer"]["Session"];

type SessionContextValue = {
  session: AppSession | null;
  isPending: boolean;
  refetch: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data, isPending, refetch } = useSession();

  const value = useMemo(
    () => ({
      session: data ?? null,
      isPending,
      refetch,
    }),
    [data, isPending, refetch],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useAuthSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useAuthSession must be used within AuthProvider");
  }
  return ctx;
}
