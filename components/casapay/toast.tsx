"use client";

import { useEffect } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import { CASA_APPS, formatPi } from "@/lib/casapay/data";
import { cn } from "@/lib/utils";
import { IconX, StatusIcon } from "./ui";

/**
 * Surfaces a payment result that resolved after the checkout screen was
 * already closed, so a confirmed or failed payment is never missed.
 */
export function StatusToast() {
  const { notice, dismissNotice, openTx } = useCasaPay();

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(dismissNotice, 6000);
    return () => clearTimeout(t);
  }, [notice, dismissNotice]);

  if (!notice) return null;
  const { tx } = notice;
  const success = tx.status === "success";

  return (
    <div className="fixed inset-x-0 top-0 z-[65] flex justify-center px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)]" role="status" aria-live="polite">
      <div
        className={cn(
          "cp-fade-up flex w-full max-w-sm items-center gap-2 rounded-2xl border bg-card p-2 shadow-[0_18px_36px_-20px_rgba(15,30,28,0.4)]",
          success ? "border-success/25" : "border-failed/25",
        )}
      >
        <button
          type="button"
          onClick={() => {
            openTx(tx.id);
            dismissNotice();
          }}
          className="cp-press flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1.5 text-left"
        >
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full",
              success ? "bg-success-soft text-success" : "bg-failed-soft text-failed",
            )}
          >
            <StatusIcon status={tx.status} className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">{success ? "Payment successful" : "Payment failed"}</p>
            <p className="truncate text-xs text-muted-foreground">
              {CASA_APPS[tx.app].name} · {formatPi(tx.amount)}
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={dismissNotice}
          aria-label="Dismiss"
          className="cp-press shrink-0 rounded-full p-2 text-muted-foreground hover:bg-muted"
        >
          <IconX className="size-4" />
        </button>
      </div>
    </div>
  );
}
