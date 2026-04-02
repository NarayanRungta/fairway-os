import { redirect } from "next/navigation";
import { getServerSession } from "@/server/auth-session";
import { SignInForm } from "@/components/features/sign-in-form";

export const metadata = {
  title: "Sign in | Fairway OS",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getServerSession();
  if (session) {
    const params = await searchParams;
    redirect(params.next ?? "/dashboard");
  }

  const params = await searchParams;

  return (
    <section className="mx-auto flex w-full max-w-md flex-1 items-center py-8">
      <SignInForm next={params.next} />
    </section>
  );
}
