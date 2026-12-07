import type { MiningState } from "./mining";

export const STREAK_STEPS = [3, 7, 14, 30];
export const MINED_STEPS = [10, 50, 100, 500];

export interface BadgeTier {
  threshold: number;
  earned: boolean;
}

export interface BadgeGroup {
  current: number;
  tiers: BadgeTier[];
  next: number | null;
}

function dayIndex(ms: number): number {
  const d = new Date(ms);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

/** Longest run of consecutive check-in days on record, never lower than the live streak. */
export function bestStreak(m: MiningState): number {
  const days = Array.from(new Set(m.checkInHistory.map((c) => dayIndex(c.checkedInAt)))).sort((a, b) => a - b);
  let best = days.length ? 1 : 0;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    run = days[i] === days[i - 1] + 1 ? run + 1 : 1;
    if (run > best) best = run;
  }
  return Math.max(best, m.checkInStreak);
}

function group(current: number, steps: number[]): BadgeGroup {
  const tiers = steps.map((threshold) => ({ threshold, earned: current >= threshold }));
  const next = steps.find((s) => current < s) ?? null;
  return { current, tiers, next };
}

export function badgesFor(m: MiningState): { streak: BadgeGroup; mined: BadgeGroup } {
  return {
    streak: group(bestStreak(m), STREAK_STEPS),
    mined: group(Math.floor(m.totalClaimed * 100) / 100, MINED_STEPS),
  };
}
