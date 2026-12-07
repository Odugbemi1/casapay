"use client";

import { useState } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import { TX_KEY } from "@/lib/casapay/data";
import { Button, IconDatabase, IconX, Spinner } from "./ui";

export function StorageNotice() {
  const { trouble, loadFailed, listKeys, deleteKey } = useCasaPay();
  const [open, setOpen] = useState(false);
  const [keys, setKeys] = useState<string[] | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  const openManager = async () => {
    setOpen(true);
    setKeys(null);
    setKeys(await listKeys());
  };

  const remove = async (key: string) => {
    setRemoving(key);
    const ok = await deleteKey(key);
    if (ok) setKeys((k) => (k ? k.filter((x) => x !== key) : k));
    setRemoving(null);
  };

  const message = loadFailed
    ? "Couldn't load your payment history. Retrying…"
    : trouble === "full"
      ? "Your Pi storage is full, so your latest payment record isn't saved yet."
      : trouble === "retrying"
        ? "Saving your payment record… retrying shortly."
        : null;

  return (
    <>
      {message && (
        <div className="fixed inset-x-0 top-0 z-[60] flex justify-center px-4 pt-3" role="status">
          <div className="flex max-w-md items-center gap-3 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium shadow-sm">
            <span className="size-2 shrink-0 rounded-full bg-pending cp-pulse" aria-hidden="true" />
            <span>{message}</span>
            {trouble === "full" && (
              <button type="button" onClick={openManager} className="shrink-0 font-semibold text-primary">
                Free space
              </button>
            )}
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/40" onClick={() => setOpen(false)}>
          <div
            className="cp-sheet cp-safe-bottom w-full max-w-md rounded-t-3xl bg-card px-5 pt-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Free up storage"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <IconDatabase className="size-5 text-primary" />
                <p className="text-base font-semibold">Free up storage</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close">
                <IconX className="size-5" />
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Remove older saved data you no longer need. Your CasaPay payment history is kept.
            </p>
            <ul className="mt-4 flex max-h-72 flex-col divide-y divide-border overflow-y-auto">
              {keys === null ? (
                <li className="flex justify-center py-6">
                  <Spinner className="text-primary" />
                </li>
              ) : keys.filter((k) => k !== TX_KEY).length === 0 ? (
                <li className="py-4 text-sm text-muted-foreground">No other saved data to remove.</li>
              ) : (
                keys
                  .filter((k) => k !== TX_KEY)
                  .map((k) => (
                    <li key={k} className="flex items-center justify-between gap-3 py-3">
                      <span className="cp-nums truncate text-sm">{k}</span>
                      <Button variant="outline" className="min-h-9 px-3 text-sm" disabled={removing !== null} onClick={() => remove(k)}>
                        {removing === k ? <Spinner /> : "Remove"}
                      </Button>
                    </li>
                  ))
              )}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
