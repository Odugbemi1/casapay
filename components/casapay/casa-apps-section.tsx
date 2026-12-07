"use client";

import { LAUNCHER_ENTRIES, isSafeLauncherUrl } from "@/lib/casapay/launcher";
import { AppMark, Card, Eyebrow, IconArrowOut, IconGrid } from "./ui";

export function CasaAppsSection() {
  return (
    <section className="flex flex-col gap-3" aria-label="Casa apps">
      <Eyebrow>Casa apps</Eyebrow>
      <Card className="divide-y divide-border overflow-hidden">
        {LAUNCHER_ENTRIES.map((entry) => {
          const live = isSafeLauncherUrl(entry.url);
          const mark =
            entry.id === "casaloophub" ? (
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <IconGrid className="size-4" />
              </span>
            ) : (
              <AppMark app={entry.id} size="sm" />
            );
          const body = (
            <>
              {mark}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">{entry.name}</p>
                <p className="truncate text-xs text-muted-foreground">{live ? entry.blurb : "Link not added yet"}</p>
              </div>
              {live && <IconArrowOut className="size-4 shrink-0 text-primary" />}
            </>
          );
          return live ? (
            <a key={entry.id} href={entry.url} className="cp-press flex items-center gap-3 px-4 py-3">
              {body}
            </a>
          ) : (
            <div key={entry.id} className="flex items-center gap-3 px-4 py-3 opacity-60">
              {body}
            </div>
          );
        })}
      </Card>
    </section>
  );
}
