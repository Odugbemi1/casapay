"use client";

import { useState } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import { DAILY_CHECKIN_BOOST, canCheckIn, formatCasa, miningDateLabel, nextCheckInAt } from "@/lib/casapay/mining";
import { Button, Card, IconCheck, Spinner } from "./ui";

export function DailyCheckinCard() {
  const { mining, now, checkInDaily, miningRestoring } = useCasaPay();
  const [busy, setBusy] = useState(false);
  const [justCheckedIn, setJustCheckedIn] = useState(false);
  const [failed, setFailed] = useState(false);

  const available = canCheckIn(mining, now);
  const next = nextCheckInAt(mining);

  const handleCheckIn = async () => {
    setBusy(true);
    setFailed(false);
    const ok = await checkInDaily();
    setBusy(false);
    if (ok) {
      setJustCheckedIn(true);
      setTimeout(() => setJustCheckedIn(false), 4000);
    } else {
      setFailed(true);
    }
  };

  const status = miningRestoring
    ? "Restoring your mining progress…"
    : failed
      ? "Couldn't check in just now. Please try again."
      : available
        ? `Check in once a day for a +${formatCasa(DAILY_CHECKIN_BOOST)} CASA boost.`
        : next
          ? `Checked in today. Next boost ${miningDateLabel(next)}.`
          : "Checked in today.";

  return (
    <Card className="flex items-center gap-3.5 p-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <IconCheck className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold text-foreground">Daily check-in</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{status}</p>
        {mining.checkInStreak > 0 && (
          <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.1em] text-primary">
            {mining.checkInStreak}-day streak
          </p>
        )}
      </div>
      {justCheckedIn ? (
        <span className="shrink-0 text-sm font-semibold text-success">+{formatCasa(DAILY_CHECKIN_BOOST)}</span>
      ) : (
        <Button className="shrink-0" onClick={handleCheckIn} disabled={!available || busy || miningRestoring}>
          {busy ? <Spinner className="size-4" /> : available ? "Check in" : "Done"}
        </Button>
      )}
    </Card>
  );
}
