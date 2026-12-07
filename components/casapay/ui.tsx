"use client";

import type { ButtonHTMLAttributes, ReactNode, SVGProps } from "react";
import { cn } from "@/lib/utils";
import { CASA_APPS, STATUS_LABEL, type AppId, type TxStatus } from "@/lib/casapay/data";

type IconProps = SVGProps<SVGSVGElement>;

function S({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconHome = (p: IconProps) => (
  <S {...p}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></S>
);
export const IconList = (p: IconProps) => (
  <S {...p}><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></S>
);
export const IconGrid = (p: IconProps) => (
  <S {...p}><rect x="3" y="3" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" /></S>
);
export const IconCheck = (p: IconProps) => (
  <S {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></S>
);
export const IconX = (p: IconProps) => (
  <S {...p}><path d="M6 6l12 12M18 6 6 18" /></S>
);
export const IconClock = (p: IconProps) => (
  <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></S>
);
export const IconBack = (p: IconProps) => (
  <S {...p}><path d="M15 5 8 12l7 7" /></S>
);
export const IconChevron = (p: IconProps) => (
  <S {...p}><path d="m9 5 7 7-7 7" /></S>
);
export const IconShield = (p: IconProps) => (
  <S {...p}><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6L12 3Z" /><path d="m9 12 2.2 2.2L15.5 10" /></S>
);
export const IconArrowOut = (p: IconProps) => (
  <S {...p}><path d="M14 4h6v6" /><path d="M20 4 11 13" /><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" /></S>
);
export const IconCopy = (p: IconProps) => (
  <S {...p}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></S>
);
export const IconRetry = (p: IconProps) => (
  <S {...p}><path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5" /><path d="M20 4v4.5h-4.5" /><path d="M20 12a8 8 0 0 1-13.7 5.7L4 15.5" /><path d="M4 20v-4.5h4.5" /></S>
);
export const IconAlert = (p: IconProps) => (
  <S {...p}><path d="M12 3 2.5 20h19L12 3Z" /><path d="M12 10v4.5M12 17.5h.01" /></S>
);
export const IconSpark = (p: IconProps) => (
  <S {...p}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" /></S>
);
export const IconDatabase = (p: IconProps) => (
  <S {...p}><ellipse cx="12" cy="5.5" rx="7.5" ry="2.5" /><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13" /><path d="M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5" /></S>
);
export const IconReceiptStack = (p: IconProps) => (
  <S {...p}>
    <path d="M7 4h13a1 1 0 0 1 1 1v14.2a.7.7 0 0 1-1.06.6l-1.69-1.02a.7.7 0 0 0-.72 0l-1.68 1.02a.7.7 0 0 1-.72 0l-1.68-1.02a.7.7 0 0 0-.72 0l-1.68 1.02a.7.7 0 0 1-.72 0l-1.68-1.02a.7.7 0 0 0-.72 0L7 19.8" />
    <path d="M10.5 9h6M10.5 12.5h6M10.5 16h3.5" />
    <path d="M4 8v9.5A2.5 2.5 0 0 0 6.5 20H7" />
  </S>
);

export const IconBolt = (p: IconProps) => (
  <S {...p}><path d="M12.5 3 5 13.5h5.5L11 21l7.5-10.5H13L12.5 3Z" /></S>
);
export const IconGem = (p: IconProps) => (
  <S {...p}><path d="M6 4h12l3 5-9 11L3 9l3-5Z" /><path d="M3 9h18M9 4l1.5 5L9 21M15 4l-1.5 5L15 21" /></S>
);
export const IconUsers = (p: IconProps) => (
  <S {...p}><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6" /><path d="M16.5 5.5A3.2 3.2 0 0 1 16.5 11.8" /><path d="M21 20c0-3-2-5.3-4.5-5.9" /></S>
);
export const IconShare = (p: IconProps) => (
  <S {...p}><circle cx="18" cy="5.5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="18.5" r="2.5" /><path d="m8.2 10.8 7.6-4.2M8.2 13.2l7.6 4.2" /></S>
);
export const IconSearch = (p: IconProps) => (
  <S {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.3-4.3" /></S>
);
export const IconInfo = (p: IconProps) => (
  <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.5h.01" /></S>
);
export const IconGift = (p: IconProps) => (
  <S {...p}><rect x="3.5" y="9" width="17" height="12" rx="1.5" /><path d="M3.5 13h17" /><path d="M12 9v12" /><path d="M12 9C10 7 8 6.5 7 7.5S7 10 9 9.8 12 9 12 9Z" /><path d="M12 9c2-2 4-2.5 5-1.5s0 3-2 2.8-3-1.3-3-1.3Z" /></S>
);
export const IconFlag = (p: IconProps) => (
  <S {...p}><path d="M5 3v18" /><path d="M5 4h13l-3 4 3 4H5" /></S>
);
export const IconWifiOff = (p: IconProps) => (
  <S {...p}><path d="M2 8.5a16 16 0 0 1 5.3-3.3M22 8.5a16 16 0 0 0-8.6-4.2M6 12.5a10 10 0 0 1 4-2.1M18 12.5a10 10 0 0 0-2.4-2M9.5 16a5 5 0 0 1 5 0" /><path d="M12 20h.01" /><path d="M3 3l18 18" /></S>
);
export const IconCalendar = (p: IconProps) => (
  <S {...p}><rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /></S>
);
export const IconWave = (p: IconProps) => (
  <S {...p}><path d="M3 15c1.5-3 3-3 4.5 0s3 3 4.5 0 3-3 4.5 0 3 3 4.5 0" /></S>
);
export const IconSun = (p: IconProps) => (
  <S {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></S>
);
export const IconMoon = (p: IconProps) => (
  <S {...p}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" /></S>
);
export const IconMonitor = (p: IconProps) => (
  <S {...p}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></S>
);
export const IconQr = (p: IconProps) => (
  <S {...p}><rect x="3.5" y="3.5" width="7" height="7" rx="1" /><rect x="13.5" y="3.5" width="7" height="7" rx="1" /><rect x="3.5" y="13.5" width="7" height="7" rx="1" /><path d="M14 14h2.5v2.5H14zM19.5 14v.01M14 19.5h.01M18 18h2.5v2.5H18z" /></S>
);
export const IconAward = (p: IconProps) => (
  <S {...p}><circle cx="12" cy="9" r="5.5" /><path d="M8.5 13.5 7 21l5-3 5 3-1.5-7.5" /></S>
);
export const IconLock = (p: IconProps) => (
  <S {...p}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></S>
);

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn("inline-block size-4 rounded-full border-2 border-current border-t-transparent cp-spin", className)}
      aria-hidden="true"
    />
  );
}

type Variant = "primary" | "ink" | "outline" | "ghost" | "danger";

export function Button({
  variant = "primary",
  block,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean }) {
  const styles: Record<Variant, string> = {
    primary: "bg-primary text-primary-foreground hover:bg-primary/90",
    ink: "bg-ink text-ink-foreground hover:bg-ink/90",
    outline: "border border-border bg-card text-foreground hover:bg-muted",
    ghost: "text-foreground hover:bg-muted",
    danger: "bg-failed text-destructive-foreground hover:bg-failed/90",
  };
  return (
    <button
      type="button"
      className={cn(
        "cp-press inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-semibold disabled:pointer-events-none disabled:opacity-45",
        styles[variant],
        block && "w-full",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn("cp-press inline-flex size-10 items-center justify-center rounded-full text-foreground hover:bg-muted", className)}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border border-border bg-card", className)}>{children}</div>;
}

const STATUS_STYLE: Record<TxStatus, string> = {
  pending: "bg-pending-soft text-pending",
  success: "bg-success-soft text-success",
  failed: "bg-failed-soft text-failed",
};

export function StatusIcon({ status, className }: { status: TxStatus; className?: string }) {
  if (status === "success") return <IconCheck className={className} />;
  if (status === "failed") return <IconX className={className} />;
  return <IconClock className={className} />;
}

export function StatusBadge({ status, short }: { status: TxStatus; short?: boolean }) {
  const text = short ? (status === "pending" ? "Pending" : status === "success" ? "Successful" : "Failed") : STATUS_LABEL[status];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold", STATUS_STYLE[status])}>
      {status === "pending" ? (
        <span className="size-1.5 rounded-full bg-current cp-pulse" aria-hidden="true" />
      ) : (
        <StatusIcon status={status} className="size-3.5" />
      )}
      {text}
    </span>
  );
}

const APP_TINT: Record<AppId, string> = {
  casaproperty: "bg-ink text-ink-foreground",
  casaservice: "bg-teal text-ink",
  casamarket: "bg-primary text-primary-foreground",
  casamanage: "bg-secondary text-secondary-foreground",
};

export function AppMark({ app, size = "md" }: { app: AppId; size?: "sm" | "md" | "lg" }) {
  const letter = CASA_APPS[app].name.replace("Casa", "").charAt(0);
  const dims = size === "sm" ? "size-8 text-xs" : size === "lg" ? "size-12 text-base" : "size-10 text-sm";
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-xl font-bold", dims, APP_TINT[app])}
      aria-hidden="true"
    >
      {letter}
    </span>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground", className)}>{children}</p>
  );
}

export function DetailRow({ label, value, mono }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className={cn("min-w-0 break-all text-right text-sm font-medium text-foreground", mono && "cp-nums")}>{value}</dd>
    </div>
  );
}

export function ComingSoon({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border border-dashed border-muted-foreground/40 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground", className)}>
      Coming soon
    </span>
  );
}
