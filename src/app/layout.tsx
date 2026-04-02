import type { Metadata } from "next";
import { Manrope, Playfair_Display } from "next/font/google";
import "./globals.css";
import { AppToaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/components/layout/auth-provider";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

const bodyFont = Manrope({
  variable: "--font-body",
  subsets: ["latin"],
});

const displayFont = Playfair_Display({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Fairway OS",
  description: "Golf operations and player experience platform built with Next.js, Better Auth, and Drizzle on Neon.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${bodyFont.variable} ${displayFont.variable} h-full antialiased`}>
      <body className="min-h-full bg-[var(--background)] text-[var(--foreground)]">
        <AuthProvider>
          <div className="relative flex min-h-full flex-col">
            <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_15%_20%,rgba(201,225,196,.6),transparent_32%),radial-gradient(circle_at_85%_5%,rgba(170,205,179,.4),transparent_35%),linear-gradient(160deg,#f6f5ee,#f2f0e6)]" />
            <SiteHeader />
            <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pb-14 pt-6 sm:px-6 lg:px-8">
              {children}
            </main>
            <SiteFooter />
          </div>
          <AppToaster />
        </AuthProvider>
      </body>
    </html>
  );
}
