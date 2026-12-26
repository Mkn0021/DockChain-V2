import { notFound, redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { OrgProvider } from "@/components/dashboard/org-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { getMemberRole, getOrganizations, getSession } from "@/lib/auth/server";

export default async function OrgLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ org: string }>;
}) {
  const { org: slug } = await params;

  return (
    <Suspense fallback={<OrgShellSkeleton />}>
      <OrgLayoutInner slug={slug}>{children}</OrgLayoutInner>
    </Suspense>
  );
}

async function OrgLayoutInner({
  slug,
  children,
}: {
  slug: string;
  children: ReactNode;
}) {
  const [session, rawOrganizations] = await Promise.all([
    getSession(),
    getOrganizations(),
  ]);

  if (!session) {
    redirect(`/login?redirect=/${slug}/dashboard`);
  }

  const organizations = rawOrganizations.map((o) => ({
    id: o.id,
    name: o.name,
    slug: o.slug,
    logo: o.logo ?? null,
  }));

  const organization = organizations.find((o) => o.slug === slug);
  if (!organization) {
    notFound();
  }

  const role = await getMemberRole(organization.id);

  return (
    <OrgProvider
      value={{
        organization,
        organizations,
        user: {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          image: session.user.image ?? null,
        },
        role,
      }}
    >
      <DashboardShell>{children}</DashboardShell>
    </OrgProvider>
  );
}

function OrgShellSkeleton() {
  return (
    <div className="flex h-dvh bg-background">
      <aside className="hidden w-64 shrink-0 border border-border bg-muted/30 lg:block xl:w-72">
        <div className="mx-auto flex h-full max-h-full w-[90%] flex-col">
          <div className="flex h-dashboard-header w-full flex-col items-center justify-center gap-2">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-6 w-28 rounded-2xl" />
          </div>
          <div className="flex flex-1 flex-col gap-1 px-2">
            {["a", "b", "c", "d", "e", "f", "g", "h"].map((k) => (
              <Skeleton key={k} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden dashboard-canvas">
        <header className="flex h-dashboard-header items-center justify-between px-6 md:px-12 lg:px-20">
          <div className="flex items-center gap-4">
            <Skeleton className="h-8 w-32" />
          </div>
          <Skeleton className="size-10 rounded-full" />
        </header>

        <div className="w-full flex-1 overflow-auto px-6 md:px-12 lg:px-20">
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
