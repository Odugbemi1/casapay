"use client";

import { useEffect, useState } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import {
  CASA_APPS,
  KIND_LABEL,
  STALE_PENDING_MS,
  formatDateTime,
  formatPi,
  hostOf,
  receiptText,
  rentPatternFor,
} from "@/lib/casapay/data";
import {
  AppMark,
  Button,
  Card,
  DetailRow,
  Eyebrow,
  IconArrowOut,
  IconBack,
  IconButton,
  IconCalendar,
  IconCopy,
  IconFlag,
  IconReceiptStack,
  IconRetry,
  Spinner,
  StatusBadge,
  StatusIcon,
} from "./ui";

export function TransactionDetail() {
  const { openTxId, openTx, transactions, now, retry, cancelPending, returnToApp, products, flagIssue, clearIssue } = useCasaPay();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueDraft, setIssueDraft] = useState("");

  const tx = openTxId ? transactions.find((t) => t.id === openTxId) : undefined;

  useEffect(() => {
    setCopied(false);
    setNote(null);
    setIssueOpen(false);
    setIssueDraft("");
  }, [openTxId]);

  useEffect(() => {
    if (!tx) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [tx]);

  if (!tx) return null;

  const app = CASA_APPS[tx.app];
  const stale = tx.status === "pending" && now - tx.updatedAt > STALE_PENDING_MS;
  const canRetry = tx.status === "failed" && !!products?.some((p) => p.id === tx.productId && p.is_active);
  const rentPattern = tx.status === "success" ? rentPatternFor(transactions, tx) : null;

  const copyReceipt = async () => {
    const text = receiptText(tx);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setNote("Copying isn't available here. You can select the receipt text instead.");
    }
  };

  const saveReceipt = () => {
    try {
      const blob = new Blob([receiptText(tx)], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `casapay-receipt-${tx.id}.txt`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setNote("Saving a file isn't available here. Use Copy or Share instead.");
    }
  };

  const shareReceipt = async () => {
    const text = receiptText(tx);
    if (navigator.share) {
      try {
        await navigator.share({ title: "CasaPay receipt", text });
        return;
      } catch {
        return;
      }
    }
    await copyReceipt();
  };

  const doRetry = async () => {
    setBusy(true);
    await retry(tx.id);
    setBusy(false);
  };

  const sendBack = async () => {
    setBusy(true);
    setNote(null);
    const r = await returnToApp(tx.id);
    if (r === "not-saved") setNote("Your payment record is still saving. Try again in a moment.");
    setBusy(false);
  };

  const heroTone =
    tx.status === "success"
      ? "bg-success-soft text-success"
      : tx.status === "failed"
        ? "bg-failed-soft text-failed"
        : "bg-pending-soft text-pending";

  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-background" role="dialog" aria-modal="true" aria-label="Payment details">
      <div className="flex h-full w-full max-w-md flex-col">
        <header className="flex items-center gap-2 px-2 pt-3">
          <IconButton label="Back" onClick={() => openTx(null)}>
            <IconBack className="size-5" />
          </IconButton>
          <p className="text-[15px] font-semibold">Payment details</p>
        </header>

        <div className="flex-1 overflow-y-auto px-4 pb-8 pt-3">
          <div className="cp-fade-up flex flex-col gap-5">
            <section className="flex flex-col items-center gap-3 pt-2 text-center">
              <span className={`flex size-14 items-center justify-center rounded-full ${heroTone}`}>
                <StatusIcon status={tx.status} className="size-7" />
              </span>
              <StatusBadge status={tx.status} />
              <p className={`cp-nums text-4xl font-semibold ${tx.status === "failed" ? "text-muted-foreground" : ""}`}>
                {formatPi(tx.amount)}
              </p>
              <p className="max-w-xs text-pretty text-[15px] leading-snug">{tx.description}</p>
            </section>

            {tx.status === "pending" && (
              <Card className="border-pending/30 bg-pending-soft p-4">
                <p className="text-sm font-semibold text-pending">{stale ? "No confirmation received" : "Waiting for Pi Network"}</p>
                <p className="mt-1 text-sm leading-relaxed text-foreground">
                  {stale
                    ? "CasaPay never received a result from Pi Network for this payment, so it isn't marked as paid. If you closed the payment window, it did not complete here. Check your Pi wallet before paying again."
                    : "This payment hasn't been confirmed yet. It is not marked as paid until Pi Network confirms it."}
                </p>
                {stale && (
                  <Button variant="outline" className="mt-3" onClick={() => cancelPending(tx.id)}>
                    Mark as not completed
                  </Button>
                )}
              </Card>
            )}

            {tx.status === "failed" && (
              <Card className="border-failed/30 bg-failed-soft p-4">
                <p className="text-sm font-semibold text-failed">Payment failed</p>
                <p className="mt-1 text-sm leading-relaxed text-foreground">
                  The payment did not go through and no charge was confirmed. {tx.failReason}
                </p>
              </Card>
            )}

            {rentPattern && (
              <Card className="flex items-start gap-3 border-border bg-muted p-4">
                <IconCalendar className="mt-0.5 size-5 shrink-0 text-primary" />
                <div>
                  <p className="text-sm font-semibold text-foreground">Rent usually falls around this time</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Based on {rentPattern.count} confirmed rent payments to {app.name}, you&apos;ve paid roughly every{" "}
                    {rentPattern.intervalDays} days — next around {formatDateTime(rentPattern.nextExpected)}. This is just a
                    pattern from your own past payments, not a reminder or a scheduled charge.
                  </p>
                </div>
              </Card>
            )}

            <section className="flex flex-col gap-2">
              <Eyebrow>Breakdown</Eyebrow>
              <Card className="px-4">
                <dl className="divide-y divide-border">
                  <div className="flex items-center gap-3 py-3">
                    <AppMark app={tx.app} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{app.name}</p>
                      <p className="text-xs text-muted-foreground">{app.blurb}</p>
                    </div>
                  </div>
                  <DetailRow label={`${KIND_LABEL[tx.kind]} reference`} value={tx.ref} mono />
                  {tx.payee && <DetailRow label="Recipient" value={tx.payee} />}
                  <DetailRow label="Amount" value={formatPi(tx.amount)} mono />
                  <DetailRow label="Started" value={formatDateTime(tx.createdAt)} />
                  <DetailRow label="Last update" value={formatDateTime(tx.updatedAt)} />
                  <DetailRow label="CasaPay no." value={tx.id} mono />
                  {tx.returnUrl && (
                    <DetailRow
                      label="Status sent to app"
                      value={tx.returnedAt ? `Sent ${formatDateTime(tx.returnedAt)}` : "Not sent yet"}
                    />
                  )}
                </dl>
              </Card>
            </section>

            {tx.status === "success" ? (
              <section className="flex flex-col gap-2">
                <Eyebrow>Receipt</Eyebrow>
                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                  <div className="cp-ink-bg px-4 py-4 text-ink-foreground">
                    <p className="text-sm font-semibold">
                      Casa<span className="text-teal">Pay</span> receipt
                    </p>
                    <p className="text-xs text-ink-foreground/70">Confirmed by Pi Network</p>
                  </div>
                  <div className="cp-perforation -mt-[7px]" aria-hidden="true" />
                  <dl className="divide-y divide-border px-4 pb-2">
                    <DetailRow label="Receipt no." value={tx.id} mono />
                    <DetailRow label="Paid" value={formatDateTime(tx.updatedAt)} />
                    <DetailRow label="Pi payment ID" value={tx.paymentId || "—"} mono />
                    <DetailRow label="Blockchain transaction" value={tx.txid || "—"} mono />
                  </dl>
                  <div className="grid grid-cols-3 gap-2 border-t border-border p-3">
                    <Button variant="outline" onClick={copyReceipt}>
                      <IconCopy className="size-4" /> {copied ? "Copied" : "Copy"}
                    </Button>
                    <Button variant="outline" onClick={saveReceipt}>
                      <IconReceiptStack className="size-4" /> Save
                    </Button>
                    <Button variant="outline" onClick={shareReceipt}>
                      <IconArrowOut className="size-4" /> Share
                    </Button>
                  </div>
                </div>
              </section>
            ) : (
              <p className="px-1 text-sm leading-relaxed text-muted-foreground">
                A receipt is only issued once Pi Network confirms a payment.
              </p>
            )}

            {note && <p className="px-1 text-sm text-pending">{note}</p>}

            <section className="flex flex-col gap-2">
              <Eyebrow>Something wrong with this payment?</Eyebrow>
              {tx.issueNote ? (
                <Card className="flex items-start gap-3 border-border p-4">
                  <IconFlag className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">Noted {formatDateTime(tx.issueFlaggedAt)}</p>
                    <p className="mt-1 text-pretty text-sm leading-relaxed text-muted-foreground">{tx.issueNote}</p>
                  </div>
                  <button type="button" onClick={() => clearIssue(tx.id)} className="cp-press shrink-0 text-xs font-semibold text-muted-foreground">
                    Clear
                  </button>
                </Card>
              ) : issueOpen ? (
                <Card className="flex flex-col gap-3 p-4">
                  <textarea
                    value={issueDraft}
                    onChange={(e) => setIssueDraft(e.target.value.slice(0, 240))}
                    placeholder="What seemed wrong? This is kept for your own records only."
                    className="min-h-20 w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground outline-none focus:border-primary"
                    maxLength={240}
                  />
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setIssueOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={() => {
                        flagIssue(tx.id, issueDraft);
                        setIssueOpen(false);
                      }}
                      disabled={!issueDraft.trim()}
                    >
                      Save note
                    </Button>
                  </div>
                </Card>
              ) : (
                <Button variant="outline" onClick={() => setIssueOpen(true)}>
                  <IconFlag className="size-4" /> Flag an issue
                </Button>
              )}
            </section>

            <div className="flex flex-col gap-2">
              {tx.status === "failed" && (
                <Button block onClick={doRetry} disabled={busy || !canRetry}>
                  {busy ? <Spinner /> : <IconRetry className="size-4" />} Try again
                </Button>
              )}
              {tx.status === "failed" && !canRetry && (
                <p className="text-center text-xs text-muted-foreground">
                  This payment item isn&apos;t available right now. Start again from {app.name}.
                </p>
              )}
              {tx.returnUrl && tx.status !== "pending" && (
                <Button block variant={tx.status === "success" ? "primary" : "outline"} onClick={sendBack} disabled={busy}>
                  <IconArrowOut className="size-4" />
                  {tx.returnedAt ? `Send status to ${app.name} again` : `Return to ${app.name}`}
                </Button>
              )}
              {tx.returnUrl && (
                <p className="text-center text-xs text-muted-foreground">Returns to {hostOf(tx.returnUrl)}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
