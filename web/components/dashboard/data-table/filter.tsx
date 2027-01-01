"use client";

import { Select } from "@/components/ui/select";

export interface DataTableFilterOption {
  value: string;
  label: string;
}

interface DataTableFilterProps {
  label: string;
  options: readonly DataTableFilterOption[];
  value: string;
  onChange: (value: string) => void;
  matchTriggerWidth?: boolean;
  align?: "start" | "end";
}

export function DataTableFilter({
  label,
  options,
  value,
  onChange,
  matchTriggerWidth = true,
  align = "start",
}: DataTableFilterProps) {
  return (
    <Select
      value={value}
      options={options}
      onValueChange={onChange}
      triggerLabel={label}
      matchTriggerWidth={matchTriggerWidth}
      align={align}
      className="h-11 w-auto"
      contentClassName="min-w-fit"
    />
  );
}
