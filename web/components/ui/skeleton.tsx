import { cn } from "cn";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}

function SkeletonText({ className, ...props }: React.ComponentProps<"div">) {
  return <Skeleton className={cn("h-4 w-24", className)} {...props} />;
}

function SkeletonInput({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton-input"
      className={cn(
        "w-full min-w-0 animate-pulse rounded-xl border-2 border-input/70 bg-muted px-6 py-3 text-base md:text-sm",
        className
      )}
      {...props}
    >
      &nbsp;
    </div>
  );
}

type SkeletonButtonSize = "default" | "sm" | "lg";

const SKELETON_BUTTON_SIZE: Record<SkeletonButtonSize, string> = {
  sm: "h-8 px-2.5",
  default: "h-14 px-6",
  lg: "h-10 px-2.5",
};

function SkeletonButton({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"div"> & { size?: SkeletonButtonSize }) {
  return (
    <Skeleton
      className={cn("rounded-full", SKELETON_BUTTON_SIZE[size], className)}
      {...props}
    />
  );
}

function SkeletonBadge({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <Skeleton className={cn("h-8 w-24 rounded-full", className)} {...props} />
  );
}

function SkeletonSwitch({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <Skeleton
      className={cn("h-6 w-11 shrink-0 rounded-full", className)}
      {...props}
    />
  );
}

function SkeletonDetailItem({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton-detail-item"
      className={cn("flex items-center gap-3 p-3", className)}
      {...props}
    >
      <Skeleton className="size-14 shrink-0 rounded-md" />
      <div className="flex min-w-0 flex-col gap-1.5">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-5 w-24" />
      </div>
    </div>
  );
}

export {
  Skeleton,
  SkeletonBadge,
  SkeletonButton,
  SkeletonDetailItem,
  SkeletonInput,
  SkeletonSwitch,
  SkeletonText,
};
