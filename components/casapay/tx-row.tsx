"use client";

import { CASA_APPS, KIND_LABEL, formatPi, relativeTime, type Transaction } from "@/lib/casapay/data";
import { AppMark, IconChevron, StatusBadge } from "./ui";

export function TxRow({ tx, now, onOpen }: { tx: Transaction; now: number; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="cp-press flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-muted/60"
    >
      <AppMark app={tx.app} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-foreground">{tx.description}</p>
        <p className="truncate text-xs text-muted-foreground">
          {CASA_APPS[tx.app].name} · {KIND_LABEL[tx.kind]} {tx.ref} · {relativeTime(tx.createdAt, now)}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className={`cp-nums text-[15px] font-semibold ${tx.status === "failed" ? "text-muted-foreground line-through decoration-1" : "text-foreground"}`}>
          {formatPi(tx.amount)}
        </span>
        <StatusBadge status={tx.status} short />
      </div>
      <IconChevron className="size-4 shrink-0 text-muted-foreground" />
    </button>
  );
}
