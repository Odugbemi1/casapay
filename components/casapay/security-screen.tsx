"use client";

import { useCasaPay } from "@/contexts/casapay-context";
import { Button, Card, ComingSoon, IconBack, IconButton, IconCheck, IconX } from "./ui";

const CAN_SEE = [
  "Your Pi username, from signing in with Pi.",
  "The payments you make through CasaPay: what, how much, and whether Pi Network confirmed it.",
  "Your Casa Mining and referral progress, saved in your Pi account.",
];

const CANNOT_SEE = [
  "Your Pi password, passphrase or private keys.",
  "Your Pi wallet balance or payments made outside CasaPay.",
  "Anything inside other apps, unless they hand a payment to CasaPay.",
];

const WHERE = [
  {
    title: "In your Pi account",
    body: "Payment history, mining and referral progress. It follows you to any device you sign in on.",
  },
  {
    title: "On this device",
    body: "A backup copy of your mining progress, the welcome-screens flag and your light or dark choice. Clearing browser data removes these, not your Pi account copy.",
  },
  {
    title: "In a small shared record",
    body: "Which referral code was used by which account, and a count of Pioneers who opened CasaPay. It holds no payment or mining data.",
  },
];

const LIVE = [
  "Real Pi payments for catalog items",
  "Payment history, receipts and status",
  "Payment request links and QR codes",
  "Casa Mining, badges and referrals",
];

const SOON = ["Free-form amounts", "Refunds", "Split payments", "Recurring payments"];

function Bullets({ items, tone }: { items: string[]; tone: "ok" | "no" }) {
  return (
    <Card className="divide-y divide-border px-4">
      {items.map((item) => (
        <div key={item} className="flex items-start gap-3 py-3">
          <span
            className={
              tone === "ok"
                ? "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success"
                : "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-failed-soft text-failed"
            }
          >
            {tone === "ok" ? <IconCheck className="size-3" /> : <IconX className="size-3" />}
          </span>
          <p className="text-sm leading-relaxed text-foreground">{item}</p>
        </div>
      ))}
    </Card>
  );
}

export function SecurityScreen() {
  const { securityOpen, closeSecurity, openCapabilities } = useCasaPay();
  if (!securityOpen) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-background" role="dialog" aria-modal="true" aria-label="Security and privacy">
      <div className="flex h-full w-full max-w-md flex-col">
        <header className="flex items-center gap-2 px-2 pt-3">
          <IconButton label="Back" onClick={closeSecurity}>
            <IconBack className="size-5" />
          </IconButton>
          <p className="text-[15px] font-semibold">Security and privacy</p>
        </header>

        <div className="flex-1 overflow-y-auto px-4 pb-8 pt-3">
          <div className="cp-fade-up flex flex-col gap-6">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Payments happen in Pi Network&apos;s own payment window. CasaPay only receives the result, so it never handles your keys
              or holds any balance for you.
            </p>

            <section className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-success">What CasaPay can see</p>
              <Bullets items={CAN_SEE} tone="ok" />
            </section>

            <section className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-failed">What CasaPay cannot see</p>
              <Bullets items={CANNOT_SEE} tone="no" />
            </section>

            <section className="flex flex-col gap-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Where your data lives</p>
              {WHERE.map((w) => (
                <Card key={w.title} className="p-4">
                  <p className="text-sm font-semibold text-foreground">{w.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{w.body}</p>
                </Card>
              ))}
            </section>

            <section className="flex flex-col gap-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Live and coming soon</p>
              <Card className="divide-y divide-border px-4">
                {LIVE.map((l) => (
                  <div key={l} className="flex items-center justify-between gap-3 py-3">
                    <p className="text-sm text-foreground">{l}</p>
                    <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-success">
                      Live
                    </span>
                  </div>
                ))}
                {SOON.map((s) => (
                  <div key={s} className="flex items-center justify-between gap-3 py-3">
                    <p className="text-sm text-muted-foreground">{s}</p>
                    <ComingSoon />
                  </div>
                ))}
              </Card>
              <button
                type="button"
                onClick={() => {
                  closeSecurity();
                  openCapabilities();
                }}
                className="self-start text-sm font-semibold text-primary"
              >
                See the full list
              </button>
            </section>
          </div>
        </div>

        <footer className="cp-safe-bottom border-t border-border px-4 pt-3">
          <Button block variant="outline" onClick={closeSecurity}>
            Close
          </Button>
        </footer>
      </div>
    </div>
  );
}
