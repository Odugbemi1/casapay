"use client";

import { useEffect, useRef, useState } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import {
  MINE_DURATION_MS,
  MINE_RATE_PER_HOUR,
  MINE_SESSION_TOTAL,
  canStartMining,
  displayBalance,
  formatCasa,
  miningDateLabel,
  msToClock,
  sessionAccrued,
} from "@/lib/casapay/mining";
import { Button, Card, Eyebrow, IconBack, IconButton, IconBolt, IconCheck, IconGem } from "./ui";

let lastMiningClose: number | null = null;

export function MiningScreen() {
  const { miningOpen, closeMining, mining, startMining, miningTrouble, miningSyncing, miningSyncFailed, miningRestoring } =
    useCasaPay();
  const [now, setNow] = useState(() => Date.now());
  const [awayNotice, setAwayNotice] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const hadSessionRef = useRef(false);
  const [justCompleted, setJustCompleted] = useState<number | null>(null);

  useEffect(() => {
    if (!miningOpen) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [miningOpen]);

  useEffect(() => {
    if (!miningOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [miningOpen]);

  // A session that just disappeared (was active, now is not) means it finished
  // and was folded into the balance automatically — show a brief confirmation.
  useEffect(() => {
    if (mining.session) {
      hadSessionRef.current = true;
    } else if (hadSessionRef.current) {
      hadSessionRef.current = false;
      const last = mining.history[0];
      if (last) {
        setJustCompleted(last.amount);
        const t = setTimeout(() => setJustCompleted(null), 6000);
        return () => clearTimeout(t);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mining.session, mining.history]);

  useEffect(() => {
    if (miningOpen) {
      const away = lastMiningClose !== null && Date.now() - lastMiningClose > 5 * 60 * 1000;
      const longRunning = !!mining.session && Date.now() - mining.session.startedAt > 60 * 60 * 1000;
      if (mining.session && (away || longRunning)) {
        setAwayNotice(true);
        const t = setTimeout(() => setAwayNotice(false), 6000);
        return () => clearTimeout(t);
      }
    } else {
      lastMiningClose = Date.now();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [miningOpen]);

  if (!miningOpen) return null;

  const session = mining.session;
  const canStart = canStartMining(mining);
  const remaining = session ? Math.max(0, session.endsAt - now) : 0;
  const elapsed = session ? Math.min(1, (now - session.startedAt) / MINE_DURATION_MS) : 0;
  const accrued = session ? sessionAccrued(session, now) : 0;
  const balance = displayBalance(mining, now);

  const handleStart = async () => {
    setStarting(true);
    setStartFailed(false);
    const ok = await startMining();
    setStarting(false);
    if (!ok) setStartFailed(true);
  };

  const activity = [
    ...mining.history.map((e) => ({ id: `s-${e.id}`, kind: "session" as const, at: e.claimedAt, amount: e.amount })),
    ...mining.checkInHistory.map((e) => ({ id: `c-${e.id}`, kind: "checkin" as const, at: e.checkedInAt, amount: e.amount })),
  ].sort((a, b) => b.at - a.at);
  const history = showAllActivity ? activity : activity.slice(0, 8);

  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-background" role="dialog" aria-modal="true" aria-label="Casa Mining">
      <div className="flex h-full w-full max-w-md flex-col">
        <header className="flex items-center gap-2 px-2 pt-3">
          <IconButton label="Back" onClick={closeMining}>
            <IconBack className="size-5" />
          </IconButton>
          <p className="text-[15px] font-semibold">Casa Mining</p>
        </header>

        <div className="flex-1 overflow-y-auto px-4 pb-10 pt-3">
          <div className="cp-fade-up flex flex-col gap-6">
            <section className="cp-wallet-card relative overflow-hidden rounded-3xl p-6 text-ink-foreground">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-full bg-ink-foreground/10">
                  <IconGem className="size-[18px]" />
                </span>
                <p className="text-lg font-semibold tracking-tight">Casa Mining</p>
              </div>
              <p className="mt-9 text-[11px] font-medium uppercase tracking-[0.16em] text-ink-foreground/50">CASA balance</p>
              <p className="cp-nums mt-2 text-4xl font-semibold tracking-tight">{formatCasa(balance)}</p>
              {session && (
                <p className="mt-1 text-xs font-medium text-ink-foreground/50">
                  growing by {formatCasa(MINE_RATE_PER_HOUR)} every hour while mining
                </p>
              )}
              <div className="mt-8 flex items-center justify-between border-t border-ink-foreground/10 pt-4 text-sm text-ink-foreground/70">
                <span>Lifetime mined</span>
                <span className="cp-nums font-semibold text-ink-foreground">{formatCasa(mining.totalClaimed)}</span>
              </div>
            </section>

            <p className="flex items-center justify-center gap-1.5 text-center text-[13px] font-medium text-muted-foreground">
              <span className={`size-1.5 rounded-full ${!miningSyncFailed ? "bg-success" : "bg-pending"}`} />
              {miningSyncFailed
                ? "Couldn't save just now — still showing your latest balance, retrying…"
                : miningSyncing
                  ? "Saving your CASA…"
                  : "Your CASA is saved on this device"}
            </p>

            <p className="text-center text-sm leading-relaxed text-muted-foreground">
              An internal CasaLoop reward point — not Pi and not a Pi payment. Mining accrues continuously at{" "}
              {formatCasa(MINE_RATE_PER_HOUR)} per hour, up to {formatCasa(MINE_SESSION_TOTAL)} over a full 24-hour session.
            </p>

            {awayNotice && (
              <p className="cp-fade-up rounded-xl bg-success-soft px-3 py-2.5 text-center text-sm font-medium text-success">
                Welcome back — mining kept counting the whole time, even while you were away.
              </p>
            )}

            <Card className="flex flex-col items-center gap-5 p-6 text-center">
              {session ? (
                <>
                  <RingTimer progress={elapsed} />
                  <div>
                    <p className="cp-nums text-3xl font-semibold tracking-tight text-success">+{formatCasa(accrued)}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                      added to your balance so far, this session
                    </p>
                  </div>
                  <div className="flex flex-col items-center gap-0.5">
                    <p className="cp-nums text-lg font-semibold tracking-tight text-foreground">{msToClock(remaining)}</p>
                    <p className="text-sm text-muted-foreground">
                      until this session&apos;s full {formatCasa(session.amount)} is in
                    </p>
                  </div>
                  <Button block variant="outline" disabled>
                    Mining in progress…
                  </Button>
                </>
              ) : (
                <>
                  <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <IconBolt className="size-8" />
                  </span>
                  <div>
                    <p className="text-[15px] font-semibold text-foreground">Ready to mine</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Start a 24-hour session to earn {formatCasa(MINE_SESSION_TOTAL)}, added to your balance continuously
                      at {formatCasa(MINE_RATE_PER_HOUR)} per hour — no need to come back and claim it.
                    </p>
                  </div>
                  <Button block onClick={handleStart} disabled={!canStart || starting || miningRestoring}>
                    <IconBolt className="size-4" />{" "}
                    {miningRestoring ? "Restoring your progress…" : starting ? "Starting…" : "Start Mining"}
                  </Button>
                  {miningRestoring && (
                    <p className="text-xs text-muted-foreground">
                      Checking your Pi account for existing mining progress before a new session can start.
                    </p>
                  )}
                  {startFailed && (
                    <p className="text-xs text-failed">
                      Couldn&apos;t confirm this was saved to your account — please try again.
                    </p>
                  )}
                </>
              )}
              {justCompleted !== null && (
                <p className="text-sm font-semibold text-success">
                  {formatCasa(justCompleted)} session finished and was added to your balance automatically. A new
                  session can start now.
                </p>
              )}
              {miningTrouble === "retrying" && (
                <p className="text-xs text-pending">Saving your mining progress is taking a moment — it hasn&apos;t been lost.</p>
              )}
              {miningTrouble === "full" && (
                <p className="text-xs text-failed">Your saved data is full, so recent mining progress couldn&apos;t be saved yet.</p>
              )}
            </Card>

            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Eyebrow>Mining history</Eyebrow>
                <span className="text-xs text-muted-foreground">{mining.sessionsCompleted} sessions completed</span>
              </div>
              {history.length === 0 ? (
                <Card className="px-5 py-8 text-center">
                  <p className="text-sm text-muted-foreground">Finished sessions and check-ins will appear here.</p>
                </Card>
              ) : (
                <>
                  <Card className="divide-y divide-border overflow-hidden">
                    {history.map((entry) => (
                      <div key={entry.id} className="flex items-center gap-3 px-4 py-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                          {entry.kind === "session" ? <IconGem className="size-4" /> : <IconCheck className="size-4" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-foreground">
                            {entry.kind === "session" ? "Session completed" : "Daily check-in"}
                          </p>
                          <p className="text-xs text-muted-foreground">{miningDateLabel(entry.at)}</p>
                        </div>
                        <p className="cp-nums shrink-0 text-sm font-semibold text-foreground">+{formatCasa(entry.amount)}</p>
                      </div>
                    ))}
                  </Card>
                  {activity.length > 8 && (
                    <Button variant="outline" block onClick={() => setShowAllActivity((v) => !v)}>
                      {showAllActivity ? "Show less" : `Show all ${activity.length}`}
                    </Button>
                  )}
                </>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function RingTimer({ progress }: { progress: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - progress);
  return (
    <svg width="112" height="112" viewBox="0 0 96 96" className="text-primary" aria-hidden="true">
      <circle cx="48" cy="48" r={r} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="8" />
      <circle
        cx="48"
        cy="48"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 48 48)"
        style={{ transition: "stroke-dashoffset 1s linear" }}
      />
    </svg>
  );
}
