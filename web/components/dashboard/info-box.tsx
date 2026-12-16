import { cn } from "cn";

interface InfoBoxProps {
  title?: string;
  items: string[];
  className?: string;
}

export default function InfoBox({ title, items, className }: InfoBoxProps) {
  return (
    <div
      className={cn(
        "rounded-md border border-primary/10 bg-primary/4 px-4 py-6 text-primary shadow-bevel",
        className
      )}
    >
      {title && <h2 className="mb-2 text-lg md:text-xl">{title}</h2>}
      <ul className="space-y-2 text-sm text-foreground/70">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
