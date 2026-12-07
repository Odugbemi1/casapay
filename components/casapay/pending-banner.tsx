"use client";

import { useState } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import { CASA_APPS, STALE_PENDING_MS, formatPi } from "@/lib/casapay/data";
import { AppMark, Button, Card, Spinner } from "./ui";

const FRESH_MS = 90 * 1000;

export function PendingBanner() {
  const { transactions, now, retry, cancelPending, openTx } = useCasaPay();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const pending = transactions.filter((t) => t.status === "pending");
  if (pending.length === 0) return null;

  const tx = pending[0];
  const age = now - tx.updatedAt;
  const waiting = age < FRESH_MS;
  const stale = age > STALE_PENDING_MS;

  const finish = async () => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    const result = await retry(tx.id);
    setBusy(false);
    if (!result) setMessage("This payment can't be restarted right now. Try again in a moment.");
  };

  return (
    <Card className="cp-fade-up flex flex-col gap-3 border-pending/30 bg-pending-soft p-4" >
      <div role="status" aria-live="polite" className="flex items-start gap-3">
        <AppMark app={tx.app} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-pending">
            {waiting ? "Waiting for Pi Network" : "Unfinished payment"}
            {pending.length > 1 ? ` · ${pending.length} pending` : ""}
          </p>
          <p className="truncate text-[15px] font-semibold text-foreground">{tx.description}</p>
          <p className="cp-nums text-sm text-muted-foreground">
            {formatPi(tx.amount)} · {CASA_APPS[tx.app].name}
          </p>
        </div>
        {waiting && <Spinner className="mt-1 size-4 text-pending" />}
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {waiting
          ? "Pi Network hasn't confirmed this yet. Nothing is marked as paid until it does."
          : stale
            ? "No confirmation arrived from Pi Network. You can try again, or cancel it — a cancelled payment is never counted as paid."
            : "No confirmation has arrived yet. You can finish it now with Pi."}
      </p>

      {message && <p className="text-xs font-medium text-failed">{message}</p>}

      <div className="flex gap-2">
        {!waiting && (
          <Button block onClick={finish} disabled={busy} className="min-h-11">
            {busy ? <Spinner className="size-4" /> : null}
            Finish payment
          </Button>
        )}
        {stale && (
          <Button block variant="outline" className="min-h-11" onClick={() => cancelPending(tx.id)} disabled={busy}>
            Cancel
          </Button>
        )}
        {waiting && (
          <Button block variant="outline" className="min-h-11" onClick={() => openTx(tx.id)}>
            View details
          </Button>
        )}
      </div>
    </Card>
  );
}
