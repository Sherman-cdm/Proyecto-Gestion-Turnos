/**
 * Home Comercial — Landing Page Principal (`src/app/(marketing)/page.tsx`).
 * Tickets: PGT-3, PGT-21, PGT-22, PGT-49
 */

import {
  BentoShowcase,
  FaqAndFinalCta,
  FeatureComparison,
  Hero,
  InteractiveSimulator,
  PricingCards,
} from "@/components/marketing";

export default function MarketingHomePage() {
  return (
    <>
      <Hero />
      <BentoShowcase />
      <InteractiveSimulator />
      <PricingCards />
      <FeatureComparison />
      <FaqAndFinalCta />
    </>
  );
}
