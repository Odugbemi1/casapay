"use client";

import { useCasaPay } from "@/contexts/casapay-context";
import { Button, Card, ComingSoon, IconBack, IconButton, IconCheck } from "./ui";

const WORKING_NOW = [
  "Paying a catalog item that a Casa app hands off, with the price checked against the CasaPay catalog",
  "Tracking every payment through pending, successful or failed, using real Pi Network results",
  "Sending the confirmed result back to the app that started the payment",
  "A saved history of every payment on CasaPay, tied to your Pi account",
  "A receipt, but only once Pi Network has actually confirmed a payment",
];

const COMING_SOON: { title: string; body: string }[] = [
  {
    title: "Custom or free-form amounts",
    body: "Paying an amount that isn't a fixed CasaPay catalog item isn't supported yet.",
  },
  {
    title: "Refunds",
    body: "Reversing a payment that's already been confirmed isn't available inside CasaPay yet.",
  },
  {
    title: "Partial or split payments",
    body: "Paying part of an amount, or splitting one payment across more than one person, isn't supported yet.",
  },
  {
    title: "Direct confirmation to app servers",
    body: "Right now, payment status is handed back through the link that brought you here. Sending it straight to an app's own server is planned.",
  },
  {
    title: "Recurring payments",
    body: "Automatically repeating a payment, like rent every month, isn't available yet — each payment is confirmed on its own.",
  },
];

export function CapabilitiesScreen() {
  const { capabilitiesOpen, closeCapabilities } = useCasaPay();
  if (!capabilitiesOpen) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-background" role="dialog" aria-modal="true" aria-label="What CasaPay supports">
      <div className="flex h-full w-full max-w-md flex-col">
        <header className="flex items-center gap-2 px-2 pt-3">
          <IconButton label="Back" onClick={closeCapabilities}>
            <IconBack className="size-5" />
          </IconButton>
          <p className="text-[15px] font-semibold">What CasaPay supports</p>
        </header>

        <div className="flex-1 overflow-y-auto px-4 pb-8 pt-3">
          <div className="cp-fade-up flex flex-col gap-6">
            <p className="text-sm leading-relaxed text-muted-foreground">
              CasaPay only ever uses real Pi Network payments — nothing here is simulated. This is exactly what works today, and what&apos;s
              still on the way.
            </p>

            <section className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-success">Working now</p>
              <Card className="divide-y divide-border px-4">
                {WORKING_NOW.map((item) => (
                  <div key={item} className="flex items-start gap-3 py-3">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                      <IconCheck className="size-3" />
                    </span>
                    <p className="text-sm leading-relaxed text-foreground">{item}</p>
                  </div>
                ))}
              </Card>
            </section>

            <section className="flex flex-col gap-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Coming soon</p>
              <div className="flex flex-col gap-2.5">
                {COMING_SOON.map((c) => (
                  <Card key={c.title} className="border-dashed p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{c.title}</p>
                      <ComingSoon />
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
                  </Card>
                ))}
              </div>
            </section>
          </div>
        </div>

        <footer className="cp-safe-bottom border-t border-border px-4 pt-3">
          <Button block variant="outline" onClick={closeCapabilities}>
            Close
          </Button>
        </footer>
      </div>
    </div>
  );
}
