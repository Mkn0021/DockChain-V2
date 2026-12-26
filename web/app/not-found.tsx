import { cn } from "cn";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background p-6 text-center">
      <h1 className="text-2xl font-medium">Page not found</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        The link may be wrong, or you may not have access to this organization.
      </p>
      <Link href="/" className={cn(buttonVariants())}>
        Go to home page
      </Link>
    </main>
  );
}
