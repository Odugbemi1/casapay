"use client";

import { useEffect, useRef, useState } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import { IconCheck, IconWifiOff } from "./ui";

/**
 * On patchy Pi Browser connections, this makes it clear CasaPay is showing
 * the last saved information rather than looking broken or frozen, and
 * confirms when the connection returns.
 */
export function OfflineBanner() {
  const { isOnline } = useCasaPay();
  const [backOnline, setBackOnline] = useState(false);
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!isOnline) {
      wasOffline.current = true;
      setBackOnline(false);
      return;
    }
    if (!wasOffline.current) return;
    wasOffline.current = false;
    setBackOnline(true);
    const t = setTimeout(() => setBackOnline(false), 3000);
    return () => clearTimeout(t);
  }, [isOnline]);

  if (isOnline && !backOnline) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[80] flex justify-center px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)]"
      role="status"
      aria-live="polite"
    >
      <div className="cp-fade-up flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-ink-foreground shadow-[0_18px_36px_-20px_rgba(15,30,28,0.5)]">
        {isOnline ? (
          <>
            <IconCheck className="size-4 shrink-0 text-teal" />
            Back online — your changes are syncing
          </>
        ) : (
          <>
            <IconWifiOff className="size-4 shrink-0" />
            Connection lost — showing your last saved information
          </>
        )}
      </div>
    </div>
  );
}
