import { cn } from "cn";

export function GradientBackground({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 bg-no-repeat",
        "h-[min(220vw,220vh)] md:h-[min(170vw,170vh)] lg:h-[min(135vw,135vh)]",
        className
      )}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_farthest-side_at_50%_-20%_in_oklch,#000000_57%,oklch(15%_0.05_250)_64%,oklch(35%_0.15_260)_72%,oklch(50%_0.2_265)_78%,#64afff_86%,var(--background)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_farthest-side_at_50.2%_-20.2%_in_oklch,#000000_57%,oklch(15%_0.05_250)_64%,oklch(35%_0.15_260)_72%,oklch(50%_0.2_265)_78%,#64afff_86%,var(--background)_100%)] opacity-50" />
      <GradientNoise />
    </div>
  );
}

export function GradientNoise() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-[0.3] mix-blend-soft-light"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        backgroundSize: "128px 128px",
      }}
    />
  );
}
