"use client";

import type { ComponentType, SVGProps } from "react";
import { useCasaPay } from "@/contexts/casapay-context";
import type { TabId } from "@/lib/casapay/data";
import { cn } from "@/lib/utils";
import { IconHome, IconList } from "./ui";

const TABS: { id: TabId; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { id: "home", label: "Home", Icon: IconHome },
  { id: "history", label: "History", Icon: IconList },
];

export function BottomNav() {
  const { tab, setTab, transactions } = useCasaPay();
  const pending = transactions.some((t) => t.status === "pending");
  const activeIndex = TABS.findIndex((t) => t.id === tab);

  return (
    <nav className="cp-safe-bottom fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-3" aria-label="Main">
      <div className="cp-glass relative flex w-[16.5rem] items-center rounded-full p-1.5 shadow-[0_16px_36px_-18px_rgba(15,30,28,0.35)]">
        <span
          className="absolute inset-y-1.5 left-1.5 w-[calc(50%-0.1875rem)] rounded-full bg-primary shadow-[0_6px_16px_-6px_color-mix(in_oklch,var(--primary)_65%,transparent)] transition-transform duration-300 ease-out"
          style={{ transform: activeIndex === 1 ? "translateX(100%)" : "translateX(0)" }}
          aria-hidden="true"
        />
        {TABS.map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                window.scrollTo({ top: 0 });
              }}
              aria-current={active ? "page" : undefined}
              className={cn(
                "cp-press relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-sm font-semibold transition-colors",
                active ? "text-primary-foreground" : "text-muted-foreground",
              )}
            >
              <Icon className="size-[18px]" strokeWidth={1.6} />
              {label}
              {id === "history" && pending && (
                <span
                  className={cn("absolute right-4 top-1.5 size-1.5 rounded-full", active ? "bg-primary-foreground" : "bg-pending")}
                  aria-label="Pending payments"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
