import { cn } from "cn";
import Link from "next/link";

import { FeatureSection } from "@/components/homepage/feature-section";
import { Footer } from "@/components/homepage/footer";
import { HeroSection } from "@/components/homepage/hero-section";
import { LifecycleSection } from "@/components/homepage/lifecycle-section";
import { TechCloud } from "@/components/homepage/tech-cloud";
import { TestimonialSection } from "@/components/homepage/testimonial";
import { buttonVariants } from "@/components/ui/button";
import { Navbar } from "@/components/ui/navbar";

export default function HomePage() {
  return (
    <>
      <Navbar className="dark z-10">
        <a
          href="#lifecycle-section"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "bg-transparent"
          )}
        >
          How It Works?
        </a>
        <Link className={buttonVariants({ variant: "default" })} href="/login">
          Login
        </Link>
      </Navbar>

      <main className="bg-background">
        <HeroSection />
        <TechCloud />
        <FeatureSection />
        <LifecycleSection />
        <TestimonialSection />
        <Footer />
      </main>
    </>
  );
}
