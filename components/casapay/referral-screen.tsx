"use client";

import { useEffect, useRef, useState } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import {
  MILESTONE_REWARD,
  MILESTONE_STEP,
  buildReferralLink,
  milestonesReachedFor,
  referralProgress,
  totalCasaEarned,
  WELCOME_BONUS,
} from "@/lib/casapay/referral";
import { formatCasa } from "@/lib/casapay/mining";
import { Button, Card, Eyebrow, IconBack, IconButton, IconCheck, IconCopy, IconGift, IconShare, IconUsers } from "./ui";

export function ReferralScreen() {
  const {
    referralOpen,
    closeReferral,
    referral,
    myReferralCode,
    incomingCode,
    clearIncomingCode,
    redeemReferralCode,
    recordReferralShare,
    referralTrouble,
    referralSyncing,
    referralSyncFailed,
    refreshReferralStats,
  } = useCasaPay();

  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [input, setInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!referralOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    refreshReferralStats();
    return () => {
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [referralOpen]);

  useEffect(() => {
    if (referralOpen) {
      setMessage(null);
      setCopied(false);
      if (incomingCode && !referral.redeemedCode) setInput(incomingCode);
    }
  }, [referralOpen, incomingCode, referral.redeemedCode]);

  const link = buildReferralLink(myReferralCode);
  const progress = referralProgress(referral.totalReferrals);
  const milestonesReached = milestonesReachedFor(referral.totalReferrals);
  const totalEarned = totalCasaEarned(referral);
  const progressPct = progress.target > 0 ? Math.min(100, Math.round((progress.current / progress.target) * 100)) : 0;

  const prevEarnedRef = useRef(totalEarned);
  const [celebrate, setCelebrate] = useState<number | null>(null);
  useEffect(() => {
    if (totalEarned > prevEarnedRef.current) {
      const gained = totalEarned - prevEarnedRef.current;
      setCelebrate(gained);
      const t = setTimeout(() => setCelebrate(null), 6000);
      prevEarnedRef.current = totalEarned;
      return () => clearTimeout(t);
    }
    prevEarnedRef.current = totalEarned;
  }, [totalEarned]);

  if (!referralOpen) return null;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(myReferralCode);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    } catch {
      setMessage({ kind: "error", text: "Couldn't copy automatically. Long-press your code to copy it." });
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMessage({ kind: "error", text: "Couldn't copy automatically. Long-press the link above to copy it." });
    }
  };

  const handleShare = async () => {
    recordReferralShare();
    const shareData = { title: "Join me on CasaPay", text: `Use my CasaLoop referral code ${myReferralCode} on CasaPay`, url: link };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(link);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Share sheet dismissed — the share was still counted, nothing to recover.
    }
  };

  const handleRedeem = async () => {
    if (submitting) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const result = await redeemReferralCode(input);
      if (result.ok) {
        setMessage({ kind: "ok", text: `Welcome bonus added: +${formatCasa(WELCOME_BONUS)}.` });
        clearIncomingCode();
        return;
      }
      if (result.reason === "already-redeemed") {
        setMessage({ kind: "error", text: "You've already redeemed a referral code on this account." });
      } else if (result.reason === "own-code") {
        setMessage({ kind: "error", text: "That's your own code — ask a friend for theirs instead." });
      } else if (result.reason === "not-found") {
        setMessage({ kind: "error", text: "We couldn't find that referral code. Double-check it with your friend." });
      } else if (result.reason === "unavailable") {
        setMessage({ kind: "error", text: "Referral verification is temporarily unavailable. Please try again shortly." });
      } else {
        setMessage({ kind: "error", text: "That doesn't look like a valid CasaLoop referral code." });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-background" role="dialog" aria-modal="true" aria-label="Invite friends">
      <div className="flex h-full w-full max-w-md flex-col">
        <header className="flex items-center gap-2 px-2 pt-3">
          <IconButton label="Back" onClick={closeReferral}>
            <IconBack className="size-5" />
          </IconButton>
          <p className="text-[15px] font-semibold">Invite friends</p>
        </header>

        <div className="flex-1 overflow-y-auto px-4 pb-10 pt-3">
          <div className="cp-fade-up flex flex-col gap-6">
            {celebrate !== null && (
              <div className="cp-fade-up flex items-center gap-3 rounded-2xl border border-success/25 bg-success-soft p-4" role="status">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
                  <IconGift className="size-4" />
                </span>
                <p className="text-sm font-semibold text-success">
                  New reward unlocked — +{formatCasa(celebrate)} added to your CASA total.
                </p>
              </div>
            )}

            <section className="cp-wallet-card relative overflow-hidden rounded-3xl p-6 text-ink-foreground">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-full bg-ink-foreground/10">
                  <IconUsers className="size-[18px]" />
                </span>
                <p className="text-lg font-semibold tracking-tight">Casa Referral</p>
              </div>
              <p className="mt-9 text-[11px] font-medium uppercase tracking-[0.16em] text-ink-foreground/50">Your referral code</p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="cp-nums text-4xl font-semibold tracking-tight">{myReferralCode}</p>
                <button
                  type="button"
                  onClick={copyCode}
                  className="cp-press flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-ink-foreground/10 px-3.5 text-xs font-semibold text-ink-foreground"
                >
                  {codeCopied ? <IconCheck className="size-3.5" /> : <IconCopy className="size-3.5" />}
                  {codeCopied ? "Copied" : "Copy code"}
                </button>
              </div>
              <div className="mt-8 grid grid-cols-3 gap-3 border-t border-ink-foreground/10 pt-4 text-ink-foreground/70">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-foreground/45">Referrals</p>
                  <p className="cp-nums mt-1 text-lg font-semibold text-ink-foreground">{referral.totalReferrals}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-foreground/45">Milestones</p>
                  <p className="cp-nums mt-1 text-lg font-semibold text-ink-foreground">{milestonesReached}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-foreground/45">CASA earned</p>
                  <p className="cp-nums mt-1 text-lg font-semibold text-ink-foreground">{formatCasa(totalEarned)}</p>
                </div>
              </div>
            </section>

            <Card className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between">
                <Eyebrow>Progress to next reward</Eyebrow>
                {referralSyncing && <span className="text-[11px] text-muted-foreground">Checking…</span>}
              </div>
              <div className="flex items-baseline justify-between">
                <p className="cp-nums text-2xl font-semibold text-foreground">
                  {progress.current}
                  <span className="text-muted-foreground">/{progress.target}</span>
                </p>
                <p className="text-xs text-muted-foreground">{progress.label}</p>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Your first successful referral earns {formatCasa(1)}. Every {MILESTONE_STEP} successful referrals after that —{" "}
                {MILESTONE_STEP}, {MILESTONE_STEP * 2}, {MILESTONE_STEP * 3} and onward — earns another {formatCasa(MILESTONE_REWARD)}, with no
                limit. Referrals are verified so each milestone is only ever rewarded once, and only real, distinct Pi
                accounts count — self-referrals, duplicate accounts and fake referrals are never rewarded.
              </p>
              {referralSyncFailed && (
                <p className="text-xs font-medium text-pending">
                  We couldn&apos;t check for new referrals just now. Nothing you&apos;ve already earned is affected.
                </p>
              )}
            </Card>

            <Card className="flex flex-col gap-4 p-4">
              <div className="flex items-center justify-between">
                <Eyebrow>Invited Pioneers</Eyebrow>
                <p className="text-[11px] text-muted-foreground">Verified accounts only</p>
              </div>
              <div className="flex items-end justify-between gap-3">
                <p className="cp-nums text-4xl font-semibold text-foreground">{referral.totalReferrals}</p>
                <p className="max-w-[12rem] text-right text-xs leading-relaxed text-muted-foreground">
                  {referral.totalReferrals === 0
                    ? "No one has joined with your code yet."
                    : `${referral.totalReferrals} Pioneer${referral.totalReferrals === 1 ? " has" : "s have"} joined with your code.`}
                </p>
              </div>
              <ul className="grid grid-cols-4 gap-2">
                {[1, MILESTONE_STEP, MILESTONE_STEP * 2, MILESTONE_STEP * 3].map((n) => {
                  const reached = referral.totalReferrals >= n;
                  return (
                    <li
                      key={n}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2.5 text-center ${
                        reached ? "border-primary/25 bg-success-soft" : "border-dashed border-border bg-muted/40"
                      }`}
                    >
                      <span className={`cp-nums text-sm font-semibold ${reached ? "text-foreground" : "text-muted-foreground"}`}>{n}</span>
                      <span className="text-[10px] text-muted-foreground">{reached ? "Reached" : "Locked"}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="text-xs text-muted-foreground">
                Names of invited Pioneers aren&apos;t shown, to protect their privacy. Only the verified count is.
              </p>
            </Card>

            <p className="text-center text-sm leading-relaxed text-muted-foreground">
              CASA is an internal CasaLoop reward point — not Pi and not a Pi payment. Share your code with a friend; when they
              redeem a code on their own account, both of you get real, verified rewards.
            </p>

            <Card className="flex flex-col gap-3 p-4">
              <Eyebrow>Share your code</Eyebrow>
              <p className="cp-nums break-all rounded-xl bg-muted px-3 py-2.5 text-sm text-foreground">{link}</p>
              <div className="flex gap-2">
                <Button block variant="outline" onClick={handleCopyLink}>
                  {copied ? <IconCheck className="size-4" /> : <IconCopy className="size-4" />}
                  {copied ? "Copied" : "Copy link"}
                </Button>
                <Button block onClick={handleShare}>
                  <IconShare className="size-4" /> Share
                </Button>
              </div>
            </Card>

            <Card className="flex flex-col gap-3 p-4">
              <Eyebrow>Have a friend&apos;s code?</Eyebrow>
              {referral.redeemedCode ? (
                <div className="flex items-center gap-3 rounded-xl bg-success-soft px-3 py-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
                    <IconGift className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">Welcome bonus claimed</p>
                    <p className="cp-nums text-xs text-muted-foreground">
                      Redeemed {referral.redeemedCode} · +{formatCasa(WELCOME_BONUS)}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Enter a code a friend gave you directly. You can only redeem one code, once, and it can&apos;t be your own.
                    We verify it's a real, distinct account before counting it.
                  </p>
                  <div className="flex gap-2">
                    <input
                      value={input}
                      onChange={(e) => setInput(e.target.value.toUpperCase())}
                      placeholder="CP-XXXXXX"
                      className="cp-nums min-h-12 flex-1 rounded-xl border border-border bg-card px-3.5 text-[15px] uppercase tracking-wide text-foreground outline-none focus:border-primary"
                      maxLength={16}
                      disabled={submitting}
                    />
                    <Button onClick={handleRedeem} disabled={!input.trim() || submitting}>
                      {submitting ? "Checking…" : "Redeem"}
                    </Button>
                  </div>
                </>
              )}
              {message && (
                <p className={`text-sm font-medium ${message.kind === "ok" ? "text-success" : "text-failed"}`}>{message.text}</p>
              )}
            </Card>

            {referralTrouble === "retrying" && (
              <p className="text-center text-xs text-pending">Saving your referral progress is taking a moment — it hasn&apos;t been lost.</p>
            )}
            {referralTrouble === "full" && (
              <p className="text-center text-xs text-failed">Your saved data is full, so this update couldn&apos;t be saved yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
