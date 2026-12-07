"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useCasaPay, type PaymentCapability } from "@/contexts/casapay-context";
import { CASA_APPS, KIND_LABEL, formatPi, hostOf, type Handoff, type Transaction } from "@/lib/casapay/data";
import {
  AppMark,
  Button,
  ComingSoon,
  DetailRow,
  IconAlert,
  IconArrowOut,
  IconCheck,
  IconRetry,
  IconShield,
  IconX,
  Spinner,
} from "./ui";

function Notice({ tone, title, children }: { tone: "info" | "warn" | "soon"; title: string; children: ReactNode }) {
  const styles = {
    info: "border-border bg-muted",
    warn: "border-failed/30 bg-failed-soft",
    soon: "border-dashed border-muted-foreground/40 bg-card",
  }[tone];
  return (
    <div className={`rounded-2xl border p-4 ${styles}`}>
      <div className="flex flex-wrap items-center gap-2">
        {tone === "warn" && <IconAlert className="size-4 text-failed" />}
        <p className={`text-sm font-semibold ${tone === "warn" ? "text-failed" : "text-foreground"}`}>{title}</p>
        {tone === "soon" && <ComingSoon />}
      </div>
      <div className="mt-1 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </div>
  );
}

function CapabilityNotice({ cap, handoff }: { cap: PaymentCapability; handoff: Handoff }) {
  const app = CASA_APPS[handoff.app].name;
  switch (cap.state) {
    case "custom-amount":
      return (
        <Notice tone="soon" title="Custom amounts">
          {app} sent an amount without a CasaPay catalog item. Paying free-form amounts isn&apos;t supported yet, so this payment can&apos;t be taken. Nothing has been charged.
        </Notice>
      );
    case "not-in-catalog":
      return (
        <Notice tone="warn" title="Payment item not available">
          The item {app} asked for isn&apos;t in the CasaPay catalog, so this payment can&apos;t be taken. Nothing has been charged.
        </Notice>
      );
    case "amount-mismatch":
      return (
        <Notice tone="warn" title="Amount doesn't match">
          {app} asked for {formatPi(handoff.requestedAmount ?? 0)}, but this item costs {formatPi(cap.product.price_in_pi)} in the CasaPay catalog. To keep you safe, CasaPay won&apos;t take a different amount. Go back to {app} and start again.
        </Notice>
      );
    case "no-sdk":
      return (
        <Notice tone="info" title="Open in the Pi Browser to pay">
          Pi payments only run inside the Pi Browser. Open CasaPay there to complete this payment.
        </Notice>
      );
    case "loading":
      return (
        <Notice tone="info" title="Loading the payment catalog">
          Checking this item with Pi Network…
        </Notice>
      );
    default:
      return null;
  }
}

function Slip({ handoff, amount, tx, username }: { handoff: Handoff; amount: number | null; tx?: Transaction; username: string }) {
  const app = CASA_APPS[handoff.app];
  return (
    <div className="overflow-hidden rounded-3xl bg-card shadow-[0_1px_0_var(--border),0_18px_40px_-24px_color-mix(in_oklch,var(--ink)_45%,transparent)]">
      <div className="cp-ink-bg px-5 pb-6 pt-5 text-ink-foreground">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AppMark app={handoff.app} />
            <div className="min-w-0">
              <p className="text-xs text-ink-foreground/70">Payment request from</p>
              <p className="text-[15px] font-semibold">{app.name}</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-ink-foreground/10 px-2.5 py-1 text-xs font-semibold text-ink-foreground/80">
            Paying as @{username || "pioneer"}
          </span>
        </div>
        <p className="mt-6 text-sm text-ink-foreground/70">You&apos;re paying</p>
        <p className="cp-nums mt-1 text-4xl font-semibold">{amount !== null ? formatPi(amount) : "—"}</p>
        <p className="mt-2 text-pretty text-[15px] leading-snug">{handoff.description}</p>
      </div>
      <div className="cp-perforation -mt-[7px]" aria-hidden="true" />
      <dl className="divide-y divide-border px-5 pb-2">
        <DetailRow label={`${KIND_LABEL[handoff.kind]} reference`} value={handoff.ref} mono />
        <DetailRow label="From app" value={app.name} />
        {handoff.payee && <DetailRow label="Recipient" value={handoff.payee} />}
        <DetailRow label="Paid with" value="Pi Network" />
        {handoff.returnUrl && <DetailRow label="Status sent back to" value={hostOf(handoff.returnUrl)} />}
        {tx && <DetailRow label="CasaPay no." value={tx.id} mono />}
      </dl>
    </div>
  );
}

export function Checkout() {
  const {
    handoff,
    checkoutOpen,
    closeCheckout,
    dismissHandoff,
    capabilityFor,
    pay,
    retry,
    returnToApp,
    transactions,
    openTx,
    loadFailed,
    username,
  } = useCasaPay();
  const [activeTxId, setActiveTxId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [returning, setReturning] = useState(false);
  const [returnNote, setReturnNote] = useState<string | null>(null);

  useEffect(() => {
    if (!checkoutOpen) {
      setActiveTxId(null);
      setReturnNote(null);
    }
  }, [checkoutOpen]);

  useEffect(() => {
    if (!checkoutOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [checkoutOpen]);

  if (!checkoutOpen || !handoff) return null;

  const tx = activeTxId ? transactions.find((t) => t.id === activeTxId) : undefined;
  const cap = capabilityFor(handoff);
  const appName = CASA_APPS[handoff.app].name;
  const amount = tx
    ? tx.amount
    : cap.state === "ready" || cap.state === "amount-mismatch"
      ? cap.product.price_in_pi
      : handoff.requestedAmount;

  const confirm = async () => {
    if (cap.state !== "ready") return;
    setBusy(true);
    const result = await pay(handoff, cap.product);
    if (result) setActiveTxId(result.id);
    setBusy(false);
  };

  const tryAgain = async () => {
    if (!tx) return;
    setBusy(true);
    await retry(tx.id);
    setBusy(false);
  };

  const sendBack = async () => {
    if (!tx) return;
    setReturning(true);
    setReturnNote(null);
    const r = await returnToApp(tx.id);
    if (r === "not-saved") {
      setReturnNote("Your payment record hasn't finished saving yet. Please wait a moment and try again.");
    }
    setReturning(false);
  };

  const finish = () => dismissHandoff();

  const inFlight = busy || tx?.status === "pending";
  const status = tx?.status;

  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-background" role="dialog" aria-modal="true" aria-label="Checkout">
      <div className="flex h-full w-full max-w-md flex-col">
        <header className="flex items-center justify-between px-4 pt-4">
          <p className="text-sm font-semibold">
            Casa<span className="text-primary">Pay</span> checkout
          </p>
          <button
            type="button"
            onClick={status ? finish : closeCheckout}
            disabled={inFlight}
            className="cp-press inline-flex size-10 items-center justify-center rounded-full hover:bg-muted disabled:opacity-30"
            aria-label="Close checkout"
          >
            <IconX className="size-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4">
          <div className="cp-sheet flex flex-col gap-4">
            {handoff.example && !tx && (
              <p className="rounded-xl bg-pending-soft px-3 py-2 text-xs font-medium text-pending">
                Example request. Confirming it takes a real Pi payment.
              </p>
            )}

            {status === "pending" && (
              <div className="flex items-center gap-3 rounded-2xl bg-pending-soft p-4" role="status" aria-live="polite">
                <Spinner className="text-pending" />
                <div>
                  <p className="text-sm font-semibold text-pending">Pending</p>
                  <p className="text-sm text-foreground">Waiting for Pi Network to confirm. Complete the steps in the Pi payment window.</p>
                </div>
              </div>
            )}

            {status === "success" && tx && (
              <div className="cp-fade-up flex flex-col items-center gap-2 py-2 text-center" role="status" aria-live="polite">
                <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <IconCheck className="size-7" />
                </span>
                <p className="text-xl font-semibold">Payment successful</p>
                <p className="max-w-xs text-pretty text-sm leading-relaxed text-muted-foreground">
                  Pi Network confirmed your payment of {formatPi(tx.amount)} to {appName}.
                </p>
              </div>
            )}

            {status === "failed" && tx && (
              <div className="cp-fade-up flex flex-col gap-2 rounded-2xl border border-failed/30 bg-failed-soft p-4" role="alert">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-full bg-failed text-destructive-foreground">
                    <IconX className="size-4" />
                  </span>
                  <p className="text-base font-semibold text-failed">Payment failed</p>
                </div>
                <p className="text-sm leading-relaxed text-foreground">
                  The payment did not go through and no charge was confirmed. {tx.failReason}
                </p>
              </div>
            )}

            <Slip handoff={handoff} amount={amount} tx={tx} username={username} />

            {!tx && <CapabilityNotice cap={cap} handoff={handoff} />}

            {!tx && cap.state === "already-paid" && (
              <Notice tone="info" title="Already paid">
                You already paid {appName} {KIND_LABEL[handoff.kind].toLowerCase()} {handoff.ref} on this account. You won&apos;t be charged twice.
              </Notice>
            )}

            {loadFailed && !tx && (
              <Notice tone="warn" title="Payment history not loaded">
                CasaPay couldn&apos;t load your payment history yet, so payments are paused to keep your records safe. Retrying automatically…
              </Notice>
            )}

            {!tx && cap.state === "ready" && (
              <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-muted-foreground">
                <IconShield className="mt-0.5 size-4 shrink-0 text-primary" />
                The price comes from the CasaPay catalog on the server. You&apos;ll confirm the payment in the Pi payment window.
              </p>
            )}

            {returnNote && <p className="px-1 text-sm text-pending">{returnNote}</p>}
          </div>
        </div>

        <footer className="cp-safe-bottom flex flex-col gap-2 border-t border-border bg-background px-4 pt-3">
          {!tx && cap.state === "ready" && (
            <Button block onClick={confirm} disabled={busy || loadFailed}>
              {busy ? <Spinner /> : null}
              {busy ? "Opening Pi payment…" : `Pay ${formatPi(cap.product.price_in_pi)} with Pi`}
            </Button>
          )}
          {!tx && cap.state === "already-paid" && (
            <Button block variant="outline" onClick={() => { finish(); openTx(cap.tx.id); }}>
              View receipt
            </Button>
          )}
          {!tx && cap.state !== "ready" && cap.state !== "already-paid" && (
            <Button block variant="outline" onClick={finish}>
              Close
            </Button>
          )}

          {status === "pending" && (
            <Button block variant="outline" disabled>
              <Spinner /> Waiting for confirmation
            </Button>
          )}

          {status === "failed" && tx && (
            <>
              <Button block onClick={tryAgain} disabled={busy || cap.state !== "ready"}>
                <IconRetry className="size-4" /> Try again
              </Button>
              {tx.returnUrl ? (
                <Button block variant="ghost" onClick={sendBack} disabled={returning}>
                  {returning ? <Spinner /> : null} Back to {appName}
                </Button>
              ) : (
                <Button block variant="ghost" onClick={finish}>
                  Close
                </Button>
              )}
            </>
          )}

          {status === "success" && tx && (
            <>
              {tx.returnUrl ? (
                <Button block onClick={sendBack} disabled={returning}>
                  {returning ? <Spinner /> : <IconArrowOut className="size-4" />}
                  {returning ? "Saving your receipt…" : `Return to ${appName}`}
                </Button>
              ) : (
                <Button block onClick={finish}>
                  Done
                </Button>
              )}
              <Button block variant="ghost" onClick={() => { finish(); openTx(tx.id); }}>
                View receipt
              </Button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
