"use client";

import { useMemo } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import { badgesFor, type BadgeGroup } from "@/lib/casapay/badges";
import { formatCasa } from "@/lib/casapay/mining";
import { cn } from "@/lib/utils";
import { Card, Eyebrow, IconAward, IconBolt, IconGem } from "./ui";

function Row({
  title,
  group,
  unit,
  icon,
  note,
}: {
  title: string;
  group: BadgeGroup;
  unit: (n: number) => string;
  icon: "bolt" | "gem";
  note: string;
}) {
  const Icon = icon === "bolt" ? IconBolt : IconGem;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="cp-nums text-xs text-muted-foreground">{note}</p>
      </div>
      <ul className="grid grid-cols-4 gap-2">
        {group.tiers.map((t) => (
          <li
            key={t.threshold}
            className={cn(
              "flex flex-col items-center gap-1.5 rounded-xl border px-1 py-2.5 text-center",
              t.earned ? "border-primary/25 bg-success-soft" : "border-dashed border-border bg-muted/40",
            )}
          >
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-full",
                t.earned ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
              )}
            >
              {t.earned ? <IconAward className="size-4" /> : <Icon className="size-4" />}
            </span>
            <span className={cn("cp-nums text-[11px] font-semibold", t.earned ? "text-foreground" : "text-muted-foreground")}>
              {unit(t.threshold)}
            </span>
            <span className="sr-only">{t.earned ? "Earned" : "Locked"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Read-only view of Casa Mining progress: it never changes or saves mining data. */
export function BadgesSection() {
  const { mining } = useCasaPay();
  const { streak, mined } = useMemo(() => badgesFor(mining), [mining]);

  const streakNote =
    streak.next === null
      ? "All streak badges earned"
      : `${streak.next - streak.current} more day${streak.next - streak.current === 1 ? "" : "s"} to ${streak.next}-day badge`;
  const minedNote =
    mined.next === null
      ? "All mining badges earned"
      : `${formatCasa(Math.max(0, mined.next - mined.current))} to go`;

  return (
    <Card className="flex flex-col gap-5 p-4">
      <div className="flex items-center justify-between">
        <Eyebrow>Badges</Eyebrow>
        <p className="text-[11px] text-muted-foreground">From your Casa Mining</p>
      </div>
      <Row title="Check-in streak" group={streak} unit={(n) => `${n} days`} icon="bolt" note={streakNote} />
      <Row title="Total CASA mined" group={mined} unit={(n) => `${n} CASA`} icon="gem" note={minedNote} />
    </Card>
  );
}
