import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const buttonVariants = cva(
  [
    "group/button relative inline-flex shrink-0 items-center justify-center rounded-full",
    "border border-transparent bg-clip-padding",
    "text-base leading-6 font-medium whitespace-nowrap select-none",
    "outline-none transition-[background-color,box-shadow,transform,color,border-color] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)]",
    "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
    "active:scale-[0.97] active:duration-100",
    "disabled:pointer-events-none disabled:opacity-50",
    "aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
    "dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ].join(" "),
  {
    variants: {
      variant: {
        default: [
          "bg-primary text-primary-foreground shadow-bevel",
          "hover:bg-[color-mix(in_oklch,var(--primary),black_6%)]",
          "hover:shadow-[inset_0_2px_0_rgba(255,255,255,0.14),inset_0_-2px_0_rgba(0,0,0,0.42)]",
          "active:bg-[color-mix(in_oklch,var(--primary),black_12%)]",
          "active:shadow-[inset_0_2px_6px_rgba(0,0,0,0.35),inset_0_-2px_0_rgba(0,0,0,0.12)]",
        ].join(" "),
        outline: [
          "border-foreground/25! bg-transparent text-foreground bg-background",
          "shadow-[inset_0_2px_0_rgba(255,255,255,0.28),inset_0_-2px_0_rgba(0,0,0,0.18)]",
          "hover:shadow-[inset_0_2px_0_rgba(255,255,255,0.14),inset_0_-2px_0_rgba(0,0,0,0.28)]",
          "active:bg-foreground/5",
          "active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.14),inset_0_-2px_0_rgba(0,0,0,0.06)]",
          "dark:border-foreground/30!",
          "dark:shadow-[inset_0_2px_0_rgba(255,255,255,0.1),inset_0_-2px_0_rgba(0,0,0,0.45)]",
          "dark:hover:shadow-[inset_0_2px_0_rgba(255,255,255,0.05),inset_0_-2px_0_rgba(0,0,0,0.6)]",
          "dark:active:bg-foreground/5",
          "dark:active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.5),inset_0_-2px_0_rgba(0,0,0,0.2)]",
        ].join(" "),
        secondary: [
          "bg-secondary text-secondary-foreground",
          "shadow-[inset_0_2px_0_rgba(255,255,255,0.22),inset_0_-2px_0_rgba(0,0,0,0.22)]",
          "hover:bg-[color-mix(in_oklch,var(--secondary),black_4%)]",
          "hover:shadow-[inset_0_2px_0_rgba(255,255,255,0.1),inset_0_-2px_0_rgba(0,0,0,0.3)]",
          "active:bg-[color-mix(in_oklch,var(--secondary),black_8%)]",
          "active:shadow-[inset_0_2px_6px_rgba(0,0,0,0.28)]",
          "aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ].join(" "),
        ghost: [
          "shadow-[inset_0_2px_0_rgba(255,255,255,0.02),inset_0_-2px_0_rgba(0,0,0,0.04)]",
          "hover:bg-muted hover:text-foreground",
          "active:bg-muted/80",
          "active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)]",
          "aria-expanded:bg-muted aria-expanded:text-foreground",
          "dark:hover:bg-muted/50",
        ].join(" "),
        destructive: [
          "bg-destructive/10 text-destructive",
          "shadow-[inset_0_2px_0_rgba(255,255,255,0.06),inset_0_-2px_0_rgba(0,0,0,0.12)]",
          "hover:bg-destructive hover:text-background",
          "hover:shadow-[inset_0_2px_0_rgba(255,255,255,0.18),inset_0_-2px_0_rgba(0,0,0,0.35)]",
          "active:bg-[color-mix(in_oklch,var(--destructive),black_10%)] active:text-background",
          "active:shadow-[inset_0_2px_6px_rgba(0,0,0,0.4)]",
          "focus-visible:border-destructive/40 focus-visible:ring-destructive/20",
          "dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        ].join(" "),
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "gap-1.5 px-6 py-4 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),8px)] px-2 py-0 text-xs in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 rounded-[min(var(--radius-md),10px)] px-2.5 py-0 text-sm in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5",
        lg: "h-10 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-9",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),8px)] in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-8 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-md",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
