export type AppId = "casaproperty" | "casaservice" | "casamarket" | "casamanage";
export type RefKind = "rent" | "booking" | "order" | "listing" | "fee";
export type TxStatus = "pending" | "success" | "failed";
export type TabId = "home" | "history";

export interface CasaApp {
  id: AppId;
  name: string;
  blurb: string;
  kinds: RefKind[];
  defaultKind: RefKind;
}

export const CASA_APPS: Record<AppId, CasaApp> = {
  casaproperty: {
    id: "casaproperty",
    name: "CasaProperty",
    blurb: "Rent payments and property listings",
    kinds: ["rent", "listing"],
    defaultKind: "rent",
  },
  casaservice: {
    id: "casaservice",
    name: "CasaService",
    blurb: "Home service bookings",
    kinds: ["booking"],
    defaultKind: "booking",
  },
  casamarket: {
    id: "casamarket",
    name: "CasaMarket",
    blurb: "Marketplace orders",
    kinds: ["order", "listing"],
    defaultKind: "order",
  },
  casamanage: {
    id: "casamanage",
    name: "CasaManage",
    blurb: "Building and management fees",
    kinds: ["fee", "rent"],
    defaultKind: "fee",
  },
};

export const APP_LIST: CasaApp[] = Object.values(CASA_APPS);

export const KIND_LABEL: Record<RefKind, string> = {
  rent: "Rent",
  booking: "Booking",
  order: "Order",
  listing: "Listing",
  fee: "Fee",
};

export const STATUS_LABEL: Record<TxStatus, string> = {
  pending: "Pending",
  success: "Payment successful",
  failed: "Payment failed",
};

export function isAppId(v: unknown): v is AppId {
  return typeof v === "string" && Object.prototype.hasOwnProperty.call(CASA_APPS, v);
}
function isKind(v: unknown): v is RefKind {
  return typeof v === "string" && Object.prototype.hasOwnProperty.call(KIND_LABEL, v);
}
function isStatus(v: unknown): v is TxStatus {
  return v === "pending" || v === "success" || v === "failed";
}

/** A payment request handed off from another CasaLoop app. */
export interface Handoff {
  app: AppId;
  kind: RefKind;
  ref: string;
  description: string;
  payee: string;
  requestedAmount: number | null;
  productId: string | null;
  returnUrl: string | null;
  example?: boolean;
}

export interface Transaction {
  id: string;
  app: AppId;
  kind: RefKind;
  ref: string;
  description: string;
  payee: string;
  amount: number;
  productId: string;
  status: TxStatus;
  paymentId: string;
  txid: string;
  failReason: string;
  returnUrl: string;
  returnedAt: number;
  createdAt: number;
  updatedAt: number;
  /** A Pioneer's own note that something seemed wrong with this payment, kept for their own records. */
  issueNote: string;
  issueFlaggedAt: number;
}

export const TX_KEY = "casapay.tx";
export const MAX_TX = 80;

const CTRL = /[\u0000-\u001f\u007f]/g;

export function cleanStr(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v.replace(CTRL, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

const REF_RE = /^[A-Za-z0-9._#:\-\/]{1,64}$/;
const SLUG_RE = /^[A-Za-z0-9._\-]{1,64}$/;

export function safeReturnUrl(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 400) return null;
  try {
    const url = new URL(v);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol === "https:" || (local && url.protocol === "http:")) return url.toString();
    return null;
  } catch {
    return null;
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
}

export type HandoffParse = { handoff: Handoff | null; error: string | null };

/**
 * Reads a handoff from the link another Casa app opened, e.g.
 * ?app=casamarket&kind=order&ref=ORD-1042&desc=Oak%20table&amount=12&product=order_12&return=https://…
 */
export function parseHandoff(search: string): HandoffParse {
  const params = new URLSearchParams(search);
  if (!params.has("app") && !params.has("ref")) return { handoff: null, error: null };

  const app = params.get("app");
  if (!isAppId(app)) {
    return { handoff: null, error: "This payment request came from an app CasaPay doesn't recognise, so it can't be opened." };
  }
  const ref = (params.get("ref") ?? "").trim();
  if (!REF_RE.test(ref)) {
    return { handoff: null, error: `The request from ${CASA_APPS[app].name} is missing a valid reference, so CasaPay can't tell what is being paid for.` };
  }
  const kindRaw = params.get("kind");
  const kind = isKind(kindRaw) ? kindRaw : CASA_APPS[app].defaultKind;

  let requestedAmount: number | null = null;
  const amountRaw = params.get("amount");
  if (amountRaw !== null && amountRaw !== "") {
    const n = Number(amountRaw);
    if (!Number.isFinite(n) || n <= 0 || n > 1e9) {
      return { handoff: null, error: `The amount sent by ${CASA_APPS[app].name} isn't valid.` };
    }
    requestedAmount = n;
  }

  const productRaw = (params.get("product") ?? "").trim();
  const productId = SLUG_RE.test(productRaw) ? productRaw : null;

  return {
    handoff: {
      app,
      kind,
      ref,
      description: cleanStr(params.get("desc"), 140) || `${KIND_LABEL[kind]} ${ref}`,
      payee: cleanStr(params.get("to"), 60),
      requestedAmount,
      productId,
      returnUrl: safeReturnUrl(params.get("return")),
    },
    error: null,
  };
}

export const HANDOFF_PARAMS = ["app", "kind", "ref", "desc", "amount", "product", "return", "to"];

export function buildReturnUrl(tx: Transaction): string | null {
  const base = safeReturnUrl(tx.returnUrl);
  if (!base || tx.status === "pending") return null;
  const url = new URL(base);
  url.searchParams.set("casapay_status", tx.status);
  url.searchParams.set("casapay_ref", tx.ref);
  url.searchParams.set("casapay_app", tx.app);
  url.searchParams.set("casapay_tx", tx.id);
  if (tx.status === "success") {
    url.searchParams.set("casapay_payment_id", tx.paymentId);
    url.searchParams.set("casapay_txid", tx.txid);
    url.searchParams.set("casapay_amount", String(tx.amount));
  }
  return url.toString();
}

export function makeId(): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `CP-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

export function formatPi(n: number): string {
  return `${n.toLocaleString("en-US", { maximumFractionDigits: 7 })} π`;
}

export function formatDateTime(ms: number): string {
  return new Date(ms).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function dayLabel(ms: number): string {
  const d = new Date(ms);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yest.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

export function relativeTime(ms: number, now: number): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** A pending payment older than this never reported back to CasaPay. */
export const STALE_PENDING_MS = 10 * 60 * 1000;

function num(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

function sanitizeTx(raw: unknown): Transaction | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const id = cleanStr(r.id, 40);
  if (!id || !isAppId(r.app) || !isStatus(r.status)) return null;
  const amount = num(r.amount);
  if (amount <= 0) return null;
  return {
    id,
    app: r.app,
    kind: isKind(r.kind) ? r.kind : CASA_APPS[r.app].defaultKind,
    ref: cleanStr(r.ref, 64),
    description: cleanStr(r.description, 140),
    payee: cleanStr(r.payee, 60),
    amount,
    productId: cleanStr(r.productId, 64),
    status: r.status,
    paymentId: cleanStr(r.paymentId, 120),
    txid: cleanStr(r.txid, 160),
    failReason: cleanStr(r.failReason, 200),
    returnUrl: safeReturnUrl(r.returnUrl) ?? "",
    returnedAt: num(r.returnedAt),
    createdAt: num(r.createdAt) || Date.now(),
    updatedAt: num(r.updatedAt) || num(r.createdAt) || Date.now(),
    issueNote: cleanStr(r.issueNote, 240),
    issueFlaggedAt: num(r.issueFlaggedAt),
  };
}

export function sanitizeTransactions(blob: unknown): Transaction[] {
  if (!blob || typeof blob !== "object") return [];
  const items = (blob as { items?: unknown }).items;
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: Transaction[] = [];
  for (const it of items) {
    const tx = sanitizeTx(it);
    if (!tx || seen.has(tx.id)) continue;
    seen.add(tx.id);
    out.push(tx);
  }
  return out.sort((a, b) => b.createdAt - a.createdAt).slice(0, MAX_TX);
}

export function transactionsToBlob(items: Transaction[]): Record<string, unknown> {
  return { items: items.slice(0, MAX_TX).map((t) => ({ ...t })) };
}

export interface RentPattern {
  intervalDays: number;
  nextExpected: number;
  count: number;
}

/**
 * Looks for a real pattern in this Pioneer's own confirmed rent payments to
 * the same app — purely descriptive, computed from actual past payments,
 * never an invented schedule or a live reminder/notification.
 */
export function rentPatternFor(all: Transaction[], tx: Transaction): RentPattern | null {
  if (tx.kind !== "rent") return null;
  const paid = all
    .filter((t) => t.app === tx.app && t.kind === "rent" && t.status === "success")
    .sort((a, b) => a.updatedAt - b.updatedAt);
  if (paid.length < 2) return null;
  const gaps: number[] = [];
  for (let i = 1; i < paid.length; i++) gaps.push(paid[i].updatedAt - paid[i - 1].updatedAt);
  const avgMs = gaps.reduce((s, g) => s + g, 0) / gaps.length;
  if (avgMs < 24 * 60 * 60 * 1000) return null;
  const last = paid[paid.length - 1];
  return {
    intervalDays: Math.round(avgMs / (24 * 60 * 60 * 1000)),
    nextExpected: last.updatedAt + avgMs,
    count: paid.length,
  };
}

export function receiptText(tx: Transaction): string {
  const app = CASA_APPS[tx.app].name;
  return [
    "CasaPay receipt",
    `Receipt no.: ${tx.id}`,
    `Amount: ${formatPi(tx.amount)}`,
    `For: ${tx.description}`,
    `${KIND_LABEL[tx.kind]} reference: ${tx.ref}`,
    `From app: ${app}`,
    tx.payee ? `Recipient: ${tx.payee}` : "",
    `Paid: ${formatDateTime(tx.updatedAt)}`,
    `Pi payment ID: ${tx.paymentId}`,
    `Blockchain transaction: ${tx.txid}`,
  ]
    .filter(Boolean)
    .join("\n");
}
