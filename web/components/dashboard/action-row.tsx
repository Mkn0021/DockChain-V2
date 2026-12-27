import { cn } from "cn";

export function ActionRow({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 max-sm:w-full max-sm:*:flex-[1_1_auto]",
        className
      )}
    >
      {children}
    </div>
  );
}
