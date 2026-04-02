"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function AdminAccessModal({ show }: { show: boolean }) {
  if (!show) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm">
      <Card className="w-full max-w-lg">
        <CardContent className="space-y-4 p-6">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
            <ShieldAlert className="h-4 w-4" />
            Admin Showcase Access
          </p>
          <h2 className="font-[var(--font-display)] text-3xl">How to access admin dashboard</h2>
          <p className="text-sm text-[var(--muted-foreground)]">
            For this showcase, use the seeded admin account:
            <br />
            <span className="font-semibold text-[var(--foreground)]">admin@fairwayos.app / DemoPass123!</span>
          </p>
          <p className="text-sm text-[var(--muted-foreground)]">
            After sign-in, open <code>/admin</code> to manage weekly pools, run simulation ticks, and control live standings.
          </p>

          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/sign-in">Sign in as admin</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/dashboard">
              Continue browsing
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
