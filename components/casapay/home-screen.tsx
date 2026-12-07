"use client";

import { useMemo } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import { CASA_APPS, formatPi, type AppId } from "@/lib/casapay/data";
import { formatCasa, isSessionReady, msToClock } from "@/lib/casapay/mining";
import { DailyCheckinCard } from "./daily-checkin-card";
import { CasaAppsSection } from "./casa-apps-section";
import { PendingBanner } from "./pending-banner";
import { ThemeToggle } from "./theme-toggle";
import { TxRow } from "./tx-row";
import {
  AppMark,
  Card,
  Eyebrow,
  IconAlert,
  IconLock,
  IconQr,
  IconBolt,
  IconChevron,
  IconGem,
  IconInfo,
  IconReceiptStack,
  IconRetry,
  IconShield,
  IconUsers,
  IconX,
  Spinner,
} from "./ui";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export function HomeScreen() {
  const {
    username,
    transactions,
    now,
    openTx,
    setTab,
    handoff,
    handoffError,
    openCheckout,
    dismissHandoff,
    mining,
    openMining,
    referral,
    openReferral,
    openCapabilities,
    syncing,
    syncNow,
    pioneerTracking,
    openRequest,
    openSecurity,
  } = useCasaPay();
  const recent = transactions.slice(0, 5);
  const pendingCount = transactions.filter((t) => t.status === "pending").length;

  const { recentSpend, successCount, byApp } = useMemo(() => {
    const recentSuccess = transactions.filter((t) => t.status === "success" && now - t.updatedAt <= THIRTY_DAYS_MS);
    const map = new Map<AppId, number>();
    for (const t of recentSuccess) map.set(t.app, (map.get(t.app) ?? 0) + t.amount);
    return {
      recentSpend: recentSuccess.reduce((sum, t) => sum + t.amount, 0),
      successCount: recentSuccess.length,
      byApp: Array.from(map.entries()).sort((a, b) => b[1] - a[1]),
    };
  }, [transactions, now]);

  return (
    <div className="flex flex-col gap-6">
      <section className="cp-wallet-card cp-fade-up relative overflow-hidden rounded-3xl p-6 text-ink-foreground">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-full bg-ink-foreground/10 text-base font-bold">π</span>
            <p className="text-lg font-semibold tracking-tight">CasaPay</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink-foreground/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-teal">
              <IconShield className="size-3.5" />
              Real Pi Payments Only
            </span>
            <button
              type="button"
              onClick={syncNow}
              disabled={syncing}
              aria-label="Sync now"
              className="cp-press flex size-8 shrink-0 items-center justify-center rounded-full bg-ink-foreground/10 text-ink-foreground/70 disabled:opacity-60"
            >
              {syncing ? <Spinner className="size-3.5" /> : <IconRetry className="size-3.5" />}
            </button>
          </div>
        </div>

        <div className="mt-9">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-foreground/50">Recent spending · 30 days</p>
          <p className="cp-nums mt-2 text-4xl font-semibold tracking-tight">{formatPi(recentSpend)}</p>
          <p className="mt-1.5 text-xs text-ink-foreground/50">
            {successCount === 0
              ? "No confirmed payments yet · no balances are held here"
              : `${successCount} confirmed payment${successCount === 1 ? "" : "s"} · no balances are held here`}
          </p>
        </div>

        {byApp.length > 0 && (
          <div className="mt-5 flex flex-col gap-2 border-t border-ink-foreground/10 pt-4">
            {byApp.slice(0, 3).map(([app, amount]) => (
              <div key={app} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AppMark app={app} size="sm" />
                  <p className="text-sm font-medium text-ink-foreground/80">{CASA_APPS[app].name}</p>
                </div>
                <p className="cp-nums text-sm font-semibold text-ink-foreground/90">{formatPi(amount)}</p>
              </div>
            ))}
            {byApp.length > 3 && (
              <p className="text-xs text-ink-foreground/45">+{byApp.length - 3} more app{byApp.length - 3 === 1 ? "" : "s"}</p>
            )}
          </div>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-ink-foreground/10 pt-4">
          <p className="text-sm font-medium text-ink-foreground/70">@{username || "pioneer"}</p>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-foreground/35">CASALOOP</p>
        </div>
      </section>

      <PendingBanner />

      <button
        type="button"
        onClick={openRequest}
        className="cp-press flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success-soft text-primary">
          <IconQr className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-foreground">Request a payment</p>
          <p className="truncate text-sm text-muted-foreground">Create a link or QR code to share</p>
        </div>
        <IconChevron className="size-4 shrink-0 text-muted-foreground" />
      </button>

      <div className="flex flex-col items-center gap-2">
        {pioneerTracking.connected && pioneerTracking.uniquePioneers !== null && (
          <p className="cp-nums inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3.5 py-1.5 text-xs font-semibold text-teal">
            <IconUsers className="size-3.5" />
            {pioneerTracking.uniquePioneers.toLocaleString()} Pioneers have used CasaPay
          </p>
        )}
        <button
          type="button"
          onClick={openCapabilities}
          className="cp-press flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground"
        >
          <IconInfo className="size-3.5" />
          See what CasaPay supports today
        </button>
      </div>

      {handoffError && (
        <Card className="flex items-start gap-3 border-failed/30 bg-failed-soft p-4">
          <IconAlert className="mt-0.5 size-5 shrink-0 text-failed" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-failed">Payment request couldn&apos;t be opened</p>
            <p className="mt-1 text-sm leading-relaxed text-foreground">{handoffError}</p>
            <p className="mt-1 text-xs text-muted-foreground">Nothing was charged. Go back to the app and start the payment again.</p>
          </div>
          <button type="button" onClick={dismissHandoff} aria-label="Dismiss" className="text-muted-foreground">
            <IconX className="size-4" />
          </button>
        </Card>
      )}

      <button
        type="button"
        onClick={openMining}
        className="cp-press flex items-center gap-3 rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/10 to-teal/10 p-4 text-left"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <IconGem className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-foreground">Casa Mining</p>
          <p className="cp-nums truncate text-sm text-muted-foreground">
            {mining.session
              ? isSessionReady(mining, now)
                ? "A session is ready to claim"
                : `${msToClock(mining.session.endsAt - now)} left · balance ${formatCasa(mining.balance)}`
              : mining.balance > 0
                ? `Balance ${formatCasa(mining.balance)} · start a new session`
                : "Start your first 24-hour session"}
          </p>
        </div>
        <span className="flex items-center gap-1 text-sm font-semibold text-primary">
          <IconBolt className="size-4" />
          <IconChevron className="size-4" />
        </span>
      </button>

      <button
        type="button"
        onClick={openReferral}
        className="cp-press flex items-center gap-3 rounded-2xl border border-teal/20 bg-gradient-to-br from-teal/10 to-primary/5 p-4 text-left"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-teal/15 text-teal">
          <IconUsers className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-foreground">Invite friends</p>
          <p className="truncate text-sm text-muted-foreground">
            {referral.redeemedCode ? "Welcome bonus claimed · share your own code too" : "Share your code, earn a welcome bonus"}
          </p>
        </div>
        <IconChevron className="size-4 shrink-0 text-teal" />
      </button>

      <DailyCheckinCard />

      <CasaAppsSection />

      <Card className="flex flex-col gap-4 p-4">
        <Eyebrow>Appearance</Eyebrow>
        <ThemeToggle />
        <button
          type="button"
          onClick={openSecurity}
          className="cp-press flex min-h-11 items-center gap-3 border-t border-border pt-4 text-left"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
            <IconLock className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-foreground">Security and privacy</span>
            <span className="block text-xs text-muted-foreground">What CasaPay can see, and what is live</span>
          </span>
          <IconChevron className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </Card>

      {handoff && (
        <button
          type="button"
          onClick={() => openCheckout()}
          className="cp-press cp-fade-up flex items-center gap-3 rounded-2xl border border-primary/25 bg-success-soft p-4 text-left"
        >
          <AppMark app={handoff.app} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-primary">Waiting for you · from {CASA_APPS[handoff.app].name}</p>
            <p className="truncate text-[15px] font-semibold text-foreground">{handoff.description}</p>
            {handoff.requestedAmount !== null && (
              <p className="cp-nums text-sm text-muted-foreground">{formatPi(handoff.requestedAmount)}</p>
            )}
          </div>
          <span className="flex items-center gap-1 text-sm font-semibold text-primary">
            Review <IconChevron className="size-4" />
          </span>
        </button>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Recent activity</p>
            {pendingCount > 0 && (
              <p className="mt-1 text-sm text-pending">
                {pendingCount} {pendingCount === 1 ? "payment is" : "payments are"} still pending confirmation
              </p>
            )}
          </div>
          {transactions.length > 0 && (
            <button type="button" onClick={() => setTab("history")} className="text-sm font-semibold text-primary">
              See all
            </button>
          )}
        </div>

        {recent.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <IconReceiptStack className="size-8" />
            </span>
            <div>
              <p className="text-[15px] font-semibold text-foreground">No payments yet</p>
              <p className="mx-auto mt-1 max-w-[16rem] text-pretty text-sm leading-relaxed text-muted-foreground">
                Rent, bookings, orders and fees from Casa apps will show up here the moment they&apos;re paid.
              </p>
            </div>
          </Card>
        ) : (
          <Card className="divide-y divide-border overflow-hidden">
            {recent.map((tx) => (
              <TxRow key={tx.id} tx={tx} now={now} onOpen={() => openTx(tx.id)} />
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
