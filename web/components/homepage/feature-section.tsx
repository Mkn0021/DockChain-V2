import { cn } from "cn";

import { Section, SectionHeader } from "../ui/section";

import {
  AnchorVisual,
  SignVisual,
  VerifyVisual,
} from "./visuals/feature-visuals";

const FEATURES = [
  {
    title: "Sign and Issue",
    Visual: SignVisual,
    description:
      "Create documents from your templates, then sign each batch with your own wallet. The platform never holds your keys.",
  },
  {
    title: "Anchor On-Chain",
    Visual: AnchorVisual,
    description:
      "Each batch is anchored as one Merkle root with your signature. Document data is never published unencrypted, and the anchor can't be changed.",
  },
  {
    title: "Verify Anywhere",
    Visual: VerifyVisual,
    description:
      "Anyone can scan the QR code and check the issuer, the time and the revocation status straight from the chain.",
  },
];

export function FeatureSection() {
  return (
    <Section>
      <SectionHeader>Three steps to trusted documents</SectionHeader>
      <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-3">
        {FEATURES.map((feature, i) => (
          <FeatureCard
            key={feature.title}
            title={feature.title}
            description={feature.description}
            className={cn(
              "rounded-md",
              i === 0 && "lg:rounded-l-4xl",
              i === FEATURES.length - 1 && "lg:rounded-r-4xl"
            )}
          >
            <feature.Visual />
          </FeatureCard>
        ))}
      </div>
    </Section>
  );
}

export function GradientNoise() {
  return (
    <div
      className="pointer-events-none absolute inset-0 opacity-[0.45] mix-blend-soft-light"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        backgroundSize: "128px 128px",
      }}
    />
  );
}

interface FeatureCardProps {
  title: string;
  children?: React.ReactNode;
  description: string;
  className?: string;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({
  children,
  title,
  description,
  className,
}) => (
  <div
    className={cn(
      "relative mx-auto flex w-full max-w-md flex-col overflow-hidden p-6 lg:max-w-none",
      "bg-[linear-gradient(to_bottom_in_oklch,#0F2CB7_0%,#081E83_40%,#020617_70%,#050505_100%)]",
      className
    )}
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,transparent_45%,rgba(5,5,5,0.55)_70%,#050505_100%)]"
    />
    <GradientNoise />
    <div className="relative z-10 flex h-full flex-col">
      <div aria-hidden="true" className="aspect-square w-full">
        {children}
      </div>
      <div className="dark mt-4">
        <h3 className="mb-2 text-2xl font-medium text-foreground">{title}</h3>
        <p className="text-muted-foreground">{description}</p>
      </div>
    </div>
  </div>
);
