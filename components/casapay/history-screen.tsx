"use client";

import { useMemo, useState } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import { APP_LIST, CASA_APPS, KIND_LABEL, dayLabel, type AppId, type TxStatus } from "@/lib/casapay/data";
import { cn } from "@/lib/utils";
import { TxRow } from "./tx-row";
import { Card, Eyebrow, IconReceiptStack, IconSearch, IconX } from "./ui";

type StatusFilter = "all" | TxStatus;

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "success", label: "Successful" },
  { id: "failed", label: "Failed" },
];

type RangeFilter = "all" | "7" | "30" | "90";

const RANGE_FILTERS: { id: RangeFilter; label: string; days: number | null }[] = [
  { id: "all", label: "Any time", days: null },
  { id: "7", label: "Last 7 days", days: 7 },
  { id: "30", label: "Last 30 days", days: 30 },
  { id: "90", label: "Last 90 days", days: 90 },
];

function StatusChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "cp-press shrink-0 rounded-full px-4 py-2 text-sm font-semibold",
        active ? "" : "border border-border bg-card text-muted-foreground",
      )}
    >
      {children}
    </button>
  );
}

function AppChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "cp-press shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium",
        active ? "bg-muted text-foreground" : "border border-border bg-card text-muted-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function HistoryScreen() {
  const { transactions, now, openTx } = useCasaPay();
  const [status, setStatus] = useState<StatusFilter>("all");
  const [app, setApp] = useState<AppId | "all">("all");
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<RangeFilter>("all");

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rangeDays = RANGE_FILTERS.find((r) => r.id === range)?.days ?? null;
    const filtered = transactions.filter((t) => {
      if (status !== "all" && t.status !== status) return false;
      if (app !== "all" && t.app !== app) return false;
      if (rangeDays !== null && now - t.createdAt > rangeDays * 24 * 60 * 60 * 1000) return false;
      if (!q) return true;
      const haystack = `${CASA_APPS[t.app].name} ${KIND_LABEL[t.kind]} ${t.ref} ${t.description} ${t.id}`.toLowerCase();
      return haystack.includes(q);
    });
    const map = new Map<string, typeof filtered>();
    for (const t of filtered) {
      const k = dayLabel(t.createdAt);
      const list = map.get(k) ?? [];
      list.push(t);
      map.set(k, list);
    }
    return Array.from(map.entries());
  }, [transactions, status, app, query, range, now]);

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">History</h1>
        <p className="mt-1 text-sm text-muted-foreground">Every CasaPay payment tied to your Pi account.</p>
      </header>

      <div className="relative">
        <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by app, reference or description"
          className="w-full rounded-full border border-border bg-card py-2.5 pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/25"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="cp-press absolute right-2.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
          >
            <IconX className="size-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="cp-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {STATUS_FILTERS.map((f) => (
            <StatusChip
              key={f.id}
              active={status === f.id}
              onClick={() => setStatus(f.id)}
            >
              {f.label}
            </StatusChip>
          ))}
        </div>
        <div className="cp-no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
          {RANGE_FILTERS.map((r) => (
            <AppChip key={r.id} active={range === r.id} onClick={() => setRange(r.id)}>
              {r.label}
            </AppChip>
          ))}
        </div>
        <div className="cp-no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
          <AppChip active={app === "all"} onClick={() => setApp("all")}>
            All apps
          </AppChip>
          {APP_LIST.map((a) => (
            <AppChip key={a.id} active={app === a.id} onClick={() => setApp(a.id)}>
              {a.name}
            </AppChip>
          ))}
        </div>
      </div>

      {groups.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 px-6 py-10 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <IconReceiptStack className="size-8" />
          </span>
          <div>
            <p className="text-[15px] font-semibold">
              {transactions.length === 0 ? "No payments yet" : "Nothing matches these filters"}
            </p>
            <p className="mx-auto mt-1 max-w-[16rem] text-pretty text-sm leading-relaxed text-muted-foreground">
              {transactions.length === 0
                ? "Completed payments will appear here, along with anything pending or failed."
                : "Try a different search, status or app."}
            </p>
          </div>
        </Card>
      ) : (
        groups.map(([day, list]) => (
          <section key={day} className="flex flex-col gap-2">
            <Eyebrow>{day}</Eyebrow>
            <Card className="divide-y divide-border overflow-hidden">
              {list.map((tx) => (
                <TxRow key={tx.id} tx={tx} now={now} onOpen={() => openTx(tx.id)} />
              ))}
            </Card>
          </section>
        ))
      )}
    </div>
  );
}
