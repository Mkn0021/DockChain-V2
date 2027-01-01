import { cn } from "cn";
import Link from "next/link";
import { FaChevronLeft } from "react-icons/fa";

import { buttonVariants } from "@/components/ui/button";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={cn(buttonVariants({ variant: "secondary" }))}>
      <FaChevronLeft aria-hidden="true" className="size-4" />
      {label}
    </Link>
  );
}
