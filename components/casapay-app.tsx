"use client";

import { CasaPayProvider, useCasaPay } from "@/contexts/casapay-context";
import { BottomNav } from "./casapay/bottom-nav";
import { CapabilitiesScreen } from "./casapay/capabilities-screen";
import { Checkout } from "./casapay/checkout";
import { HistoryScreen } from "./casapay/history-screen";
import { HomeScreen } from "./casapay/home-screen";
import { MiningScreen } from "./casapay/mining-screen";
import { OfflineBanner } from "./casapay/offline-banner";
import { Onboarding } from "./casapay/onboarding";
import { PullToRefresh } from "./casapay/pull-to-refresh";
import { ReferralScreen } from "./casapay/referral-screen";
import { RequestScreen } from "./casapay/request-screen";
import { SecurityScreen } from "./casapay/security-screen";
import { StorageNotice } from "./casapay/storage-notice";
import { StatusToast } from "./casapay/toast";
import { TransactionDetail } from "./casapay/transaction-detail";
import { Spinner } from "./casapay/ui";
import { Skeleton } from "./ui/skeleton";

function Shell() {
  const { ready, tab } = useCasaPay();

  if (!ready) {
    return (
      <div className="min-h-dvh bg-background" role="status" aria-live="polite" aria-label="Loading your payments">
        <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 pb-28 pt-4">
          <Skeleton className="h-56 w-full rounded-3xl" />
          <div className="flex flex-col gap-3">
            <Skeleton className="h-[72px] w-full rounded-2xl" />
            <Skeleton className="h-[72px] w-full rounded-2xl" />
          </div>
          <div className="flex flex-col gap-3">
            <Skeleton className="h-3 w-28" />
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="size-10 shrink-0 rounded-full" />
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton className="h-3.5 w-2/3" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                  <Skeleton className="h-4 w-14" />
                </div>
              ))}
            </div>
          </div>
          <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Spinner className="size-4 text-primary" /> Loading your payments…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background">
      <PullToRefresh>
        <main key={tab} className="cp-fade-up mx-auto w-full max-w-md px-4 pb-28 pt-4">
          {tab === "home" && <HomeScreen />}
          {tab === "history" && <HistoryScreen />}
        </main>
      </PullToRefresh>
      <BottomNav />
      <TransactionDetail />
      <Checkout />
      <MiningScreen />
      <ReferralScreen />
      <CapabilitiesScreen />
      <RequestScreen />
      <SecurityScreen />
      <StatusToast />
      <StorageNotice />
      <OfflineBanner />
      <Onboarding />
    </div>
  );
}

export function CasaPayApp() {
  return (
    <CasaPayProvider>
      <Shell />
    </CasaPayProvider>
  );
}
