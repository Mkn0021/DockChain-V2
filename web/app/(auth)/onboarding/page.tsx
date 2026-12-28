import { cn } from "cn";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { CreateOrganizationForm } from "@/components/auth/create-organization-form";
import { buttonVariants } from "@/components/ui/button";
import { getHomePath, getOrganizations, getSession } from "@/lib/auth/server";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login?redirect=/onboarding");
  }

  const { new: createAnother } = await searchParams;
  const organizations = await getOrganizations();
  if (!createAnother && organizations.length > 0) {
    redirect((await getHomePath()) ?? "/");
  }

  return (
    <AuthShell>
      <Suspense>
        <CreateOrganizationForm />
      </Suspense>
      {organizations.length > 0 ? (
        <Link
          href={(await getHomePath()) ?? "/"}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "bg-background"
          )}
        >
          Back to dashboard
        </Link>
      ) : null}
    </AuthShell>
  );
}
