"use client";

import { useState, type ComponentType, type SVGProps } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import { Button } from "./ui";
import { IconGem, IconShield, IconUsers, IconWave } from "./ui";
import { cn } from "@/lib/utils";

interface Slide {
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  body: string;
}

const SLIDES: Slide[] = [
  {
    Icon: IconWave,
    title: "Welcome to CasaPay",
    body: "One shared, trustworthy place to pay with Pi across CasaProperty, CasaService, CasaMarket and CasaManage — instead of a separate wallet for each app.",
  },
  {
    Icon: IconShield,
    title: "Real Pi payments only",
    body: "Every payment runs through official Pi Network payment capabilities and moves through clear pending, successful, or failed states — never a guess or a simulated result.",
  },
  {
    Icon: IconGem,
    title: "Casa Mining",
    body: "Run a 24-hour session to earn CASA, an internal CasaLoop reward point. Your balance grows continuously while it runs, and you can claim it once it's done.",
  },
  {
    Icon: IconUsers,
    title: "Invite friends",
    body: "Share your code. Real, verified referrals earn you CASA milestone rewards — separate from mining and never touching Pi payments.",
  },
];

export function Onboarding() {
  const { onboardingReady, onboardingSeen, markOnboardingSeen } = useCasaPay();
  const [step, setStep] = useState(0);

  if (!onboardingReady || onboardingSeen) return null;

  const slide = SLIDES[step];
  const last = step === SLIDES.length - 1;

  return (
    <div className="fixed inset-0 z-[90] flex justify-center bg-background" role="dialog" aria-modal="true" aria-label="Welcome to CasaPay">
      <div className="flex h-full w-full max-w-md flex-col px-4 pb-8 pt-[calc(env(safe-area-inset-top)+1.5rem)]">
        <div className="flex justify-end">
          <button type="button" onClick={markOnboardingSeen} className="cp-press text-sm font-medium text-muted-foreground">
            Skip
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <slide.Icon className="size-8" />
          </span>
          <div className="flex flex-col gap-2">
            <p className="text-xl font-semibold text-foreground">{slide.title}</p>
            <p className="mx-auto max-w-xs text-pretty text-[15px] leading-relaxed text-muted-foreground">{slide.body}</p>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-center gap-1.5" aria-hidden="true">
            {SLIDES.map((_, i) => (
              <span
                key={i}
                className={cn("h-1.5 rounded-full transition-all", i === step ? "w-6 bg-primary" : "w-1.5 bg-muted")}
              />
            ))}
          </div>
          <Button block onClick={() => (last ? markOnboardingSeen() : setStep((s) => s + 1))}>
            {last ? "Get started" : "Next"}
          </Button>
        </div>
      </div>
    </div>
  );
}
