"use client";

import { useRef, useState, type ReactNode } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import { IconCheck, IconRetry, Spinner } from "./ui";

const TRIGGER = 64;
const MAX_PULL = 88;

export function PullToRefresh({ children }: { children: ReactNode }) {
  const { syncNow, syncing } = useCasaPay();
  const [pull, setPull] = useState(0);
  const [justDone, setJustDone] = useState(false);
  const startY = useRef<number | null>(null);
  const pullRef = useRef(0);

  const onTouchStart = (e: React.TouchEvent) => {
    startY.current = window.scrollY <= 0 && !syncing ? e.touches[0].clientY : null;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (startY.current === null) return;
    const dy = e.touches[0].clientY - startY.current;
    const next = dy > 0 && window.scrollY <= 0 ? Math.min(MAX_PULL, dy * 0.5) : 0;
    pullRef.current = next;
    setPull(next);
  };

  const onTouchEnd = async () => {
    const reached = pullRef.current >= TRIGGER;
    startY.current = null;
    pullRef.current = 0;
    setPull(0);
    if (!reached) return;
    await syncNow();
    setJustDone(true);
    setTimeout(() => setJustDone(false), 1600);
  };

  const height = syncing ? 44 : justDone ? 36 : pull;
  const ready = pull >= TRIGGER;

  return (
    <div onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd}>
      <div
        className="mx-auto flex max-w-md items-end justify-center overflow-hidden transition-[height] duration-200"
        style={{ height }}
        role="status"
        aria-live="polite"
      >
        {height > 0 && (
          <p className="flex items-center gap-2 pb-2 text-xs font-medium text-muted-foreground">
            {syncing ? (
              <>
                <Spinner className="size-3.5 text-primary" /> Refreshing…
              </>
            ) : justDone ? (
              <>
                <IconCheck className="size-3.5 text-primary" /> Up to date
              </>
            ) : (
              <>
                <IconRetry className="size-3.5" /> {ready ? "Release to refresh" : "Pull to refresh"}
              </>
            )}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}
