import { redirect } from "next/navigation";
import { getServerSession } from "@/server/auth-session";
import { SignUpForm } from "@/components/features/sign-up-form";

export const metadata = {
  title: "Create account | Fairway OS",
};

export default async function SignUpPage({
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
      <SignUpForm next={params.next} />
    </section>
  );
}
