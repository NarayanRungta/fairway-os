"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { signIn } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  email: z.email(),
  password: z.string().min(8),
});

type SignInValues = z.infer<typeof schema>;

export function SignInForm({ next }: { next?: string }) {
  const [isPending, startTransition] = useTransition();
  const [isGooglePending, startGoogleTransition] = useTransition();
  const router = useRouter();

  const form = useForm<SignInValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = (values: SignInValues) => {
    startTransition(async () => {
      const { error } = await signIn.email({
        email: values.email,
        password: values.password,
        callbackURL: next ?? "/dashboard",
      });

      if (error) {
        toast.error(error.message ?? "Could not sign in");
        return;
      }

      toast.success("Welcome back");
      router.push(next ?? "/dashboard");
      router.refresh();
    });
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="font-[var(--font-display)] text-3xl">Welcome Back</CardTitle>
        <CardDescription>Sign in to manage tee times, bookings, and scorecards.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...form.register("password")}
            />
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>

          <Button
            type="button"
            className="w-full"
            variant="outline"
            disabled={isGooglePending}
            onClick={() => {
              startGoogleTransition(async () => {
                const { error } = await signIn.social({
                  provider: "google",
                  callbackURL: next ?? "/dashboard",
                });

                if (error) {
                  toast.error(error.message ?? "Google sign-in failed");
                }
              });
            }}
          >
            {isGooglePending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Redirecting to Google...
              </>
            ) : (
              <>
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--primary)] text-[10px] font-bold text-white">
                  G
                </span>
                Continue with Google
              </>
            )}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-[var(--muted-foreground)]">
          New to Fairway OS?{" "}
          <Link href="/sign-up" className="font-semibold text-[var(--foreground)]">
            Create account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
