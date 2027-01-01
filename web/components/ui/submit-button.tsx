"use client";

import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

import type { ComponentProps, ReactNode } from "react";

interface SubmitButtonProps extends Omit<
  ComponentProps<typeof Button>,
  "children" | "pending"
> {
  className?: string;
  children: ReactNode;
  pending: boolean;
  disabled?: boolean;
}

export const SubmitButton = ({
  className,
  children,
  pending,
  disabled = false,
  type = "submit",
  ...props
}: SubmitButtonProps) => (
  <Button
    {...props}
    className={cn("w-full", className)}
    disabled={pending || disabled}
    type={type}
  >
    {pending ? <Spinner /> : null}
    {children}
  </Button>
);
