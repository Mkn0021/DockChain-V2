"use client";

import { cn } from "cn";
import { ChevronDown } from "lucide-react";
import { useState, type ButtonHTMLAttributes, type RefCallback } from "react";

import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MenuItem } from "@/components/ui/menu-item";

interface SelectOption<T extends string | number> {
  value: T;
  label: string;
}

interface SelectProps<
  T extends string | number,
> extends ButtonHTMLAttributes<HTMLButtonElement> {
  value: T;
  options: readonly SelectOption<T>[];
  onValueChange: (value: T) => void;
  placeholder?: string;
  triggerLabel?: string;
  ref?: RefCallback<HTMLButtonElement>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "start" | "end";
  matchTriggerWidth?: boolean;
  contentClassName?: string;
  optionClassName?: string;
  buttonSize?: "default" | "sm";
}

export function Select<T extends string | number>({
  value,
  options,
  onValueChange,
  placeholder = "Select…",
  triggerLabel,
  className,
  ref,
  open: controlledOpen,
  onOpenChange,
  align = "start",
  matchTriggerWidth = true,
  contentClassName,
  optionClassName,
  buttonSize = "default",
  ...triggerProps
}: SelectProps<T>) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;
  const selectedLabel = options.find((option) => option.value === value)?.label;

  function handleOpenChange(nextOpen: boolean) {
    if (!isControlled) {
      setUncontrolledOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  }

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger
        {...triggerProps}
        ref={ref}
        className={cn(
          buttonVariants({ variant: "outline", size: buttonSize }),
          "w-full justify-between font-normal aria-invalid:border-destructive",
          className
        )}
      >
        <span className="min-w-0 truncate">
          {triggerLabel ?? selectedLabel ?? placeholder}
        </span>
        <ChevronDown className="size-4 shrink-0 opacity-50" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        matchTriggerWidth={matchTriggerWidth}
        align={align}
        className={cn("[&>*:first-child]:rounded-t-2xl", contentClassName)}
      >
        {options.map((option) => (
          <MenuItem
            key={option.value}
            size="sm"
            label={option.label}
            isActive={value === option.value}
            className={optionClassName}
            onClick={() => {
              onValueChange(option.value);
              handleOpenChange(false);
            }}
          />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
