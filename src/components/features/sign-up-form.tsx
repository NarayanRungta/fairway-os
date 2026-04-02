"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { signIn, signUp } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.email(),
  password: z.string().min(8).max(128),
});

type SignUpValues = z.infer<typeof schema>;

export function SignUpForm({ next }: { next?: string }) {
  const [isPending, startTransition] = useTransition();
  const [isGooglePending, startGoogleTransition] = useTransition();
  const router = useRouter();

  const form = useForm<SignUpValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = (values: SignUpValues) => {
    startTransition(async () => {
      const { error } = await signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
        callbackURL: next ?? "/dashboard",
      });

      if (error) {
        toast.error(error.message ?? "Could not create account");
        return;
      }

      toast.success("Account created. Welcome to Fairway OS");
      router.push(next ?? "/dashboard");
      router.refresh();
    });
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="font-[var(--font-display)] text-3xl">Create Account</CardTitle>
        <CardDescription>Start booking rounds and tracking your performance instantly.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <Label htmlFor="name">Full name</Label>
            <Input id="name" autoComplete="name" {...form.register("name")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              {...form.register("password")}
            />
          </div>
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              "Create account"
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
                  toast.error(error.message ?? "Google sign-up failed");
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
          Already have an account?{" "}
          <Link href="/sign-in" className="font-semibold text-[var(--foreground)]">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
