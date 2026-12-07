"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { pi } from "@/lib/pi";
import { usePiAuth } from "@/contexts/pi-auth-context";
import type { Product } from "@/lib/sdklite-types";
import {
  HANDOFF_PARAMS,
  STALE_PENDING_MS,
  TX_KEY,
  buildReturnUrl,
  makeId,
  parseHandoff,
  sanitizeTransactions,
  transactionsToBlob,
  type Handoff,
  type TabId,
  type Transaction,
} from "@/lib/casapay/data";
import { KeyWriter, type SaveTrouble } from "@/lib/casapay/store";
import {
  EMPTY_MINING,
  MINING_KEY,
  MINING_BACKUP_KEY,
  canCheckIn,
  canStartMining,
  checkInMining,
  extractMiningBlob,
  finalizeMiningSession,
  isSessionReady,
  miningToBlob,
  loadLocalMining,
  saveLocalMining,
  pickBetterMining,
  sanitizeMining,
  startMiningSession,
  type MiningState,
} from "@/lib/casapay/mining";
import {
  EMPTY_REFERRAL,
  REFERRAL_KEY,
  WELCOME_BONUS,
  applyVerifiedReferralCount,
  extractReferralBlob,
  readIncomingCode,
  recordShare as recordShareState,
  referralCodeFor,
  referralToBlob,
  sanitizeReferral,
  type RedeemResult,
  type ReferralState,
} from "@/lib/casapay/referral";
import {
  EMPTY_ONBOARDING,
  ONBOARDING_KEY,
  extractOnboardingBlob,
  onboardingToBlob,
  sanitizeOnboarding,
} from "@/lib/casapay/onboarding";
import type { PioneerTrackingCount } from "@/lib/casapay/pioneer-tracking";

export type PaymentCapability =
  | { state: "ready"; product: Product }
  | { state: "loading" }
  | { state: "no-sdk" }
  | { state: "custom-amount" }
  | { state: "not-in-catalog" }
  | { state: "amount-mismatch"; product: Product }
  | { state: "already-paid"; tx: Transaction };

interface CasaPayContextValue {
  ready: boolean;
  loadFailed: boolean;
  trouble: SaveTrouble;
  now: number;
  username: string;
  transactions: Transaction[];
  tab: TabId;
  setTab: (t: TabId) => void;
  handoff: Handoff | null;
  handoffError: string | null;
  checkoutOpen: boolean;
  openCheckout: (h?: Handoff) => void;
  closeCheckout: () => void;
  dismissHandoff: () => void;
  openTxId: string | null;
  openTx: (id: string | null) => void;
  products: Product[] | null;
  capabilityFor: (h: Handoff) => PaymentCapability;
  pay: (h: Handoff, product: Product) => Promise<Transaction | null>;
  retry: (txId: string) => Promise<Transaction | null>;
  cancelPending: (txId: string) => void;
  returnToApp: (txId: string) => Promise<"sent" | "not-saved" | "no-link">;
  listKeys: () => Promise<string[]>;
  deleteKey: (key: string) => Promise<boolean>;
  notice: { tx: Transaction } | null;
  dismissNotice: () => void;
  capabilitiesOpen: boolean;
  openCapabilities: () => void;
  closeCapabilities: () => void;
  miningReady: boolean;
  miningRestoring: boolean;
  miningTrouble: SaveTrouble;
  mining: MiningState;
  miningOpen: boolean;
  openMining: () => void;
  closeMining: () => void;
  startMining: () => Promise<boolean>;
  checkInDaily: () => Promise<boolean>;
  miningSyncing: boolean;
  miningSyncFailed: boolean;
  referralReady: boolean;
  referralTrouble: SaveTrouble;
  referral: ReferralState;
  myReferralCode: string;
  incomingCode: string | null;
  clearIncomingCode: () => void;
  referralOpen: boolean;
  openReferral: () => void;
  closeReferral: () => void;
  redeemReferralCode: (code: string) => Promise<RedeemResult>;
  recordReferralShare: () => void;
  referralSyncing: boolean;
  referralSyncFailed: boolean;
  refreshReferralStats: () => void;
  flagIssue: (txId: string, note: string) => void;
  clearIssue: (txId: string) => void;
  isOnline: boolean;
  syncing: boolean;
  syncNow: () => void;
  onboardingReady: boolean;
  onboardingSeen: boolean;
  markOnboardingSeen: () => void;
  pioneerTracking: PioneerTrackingCount;
  requestOpen: boolean;
  openRequest: () => void;
  closeRequest: () => void;
  securityOpen: boolean;
  openSecurity: () => void;
  closeSecurity: () => void;
}

const Ctx = createContext<CasaPayContextValue | null>(null);

function failureReason(err: unknown): string {
  const code = (err as { code?: string })?.code;
  if (code === "purchase_cancelled") return "You closed the Pi payment window before confirming.";
  if (code === "product_not_found") return "This payment item is no longer available in the CasaPay catalog.";
  return "Pi Network did not confirm the payment.";
}

export function CasaPayProvider({ children }: { children: ReactNode }) {
  const { sdk, products, user } = usePiAuth();

  const [ready, setReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [trouble, setTrouble] = useState<SaveTrouble>("none");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [tab, setTab] = useState<TabId>("home");
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [handoffError, setHandoffError] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [openTxId, setOpenTxId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [notice, setNotice] = useState<{ tx: Transaction } | null>(null);
  const [capabilitiesOpen, setCapabilitiesOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);

  const txRef = useRef<Transaction[]>([]);
  const loadedRef = useRef(false);
  const writerRef = useRef<KeyWriter | null>(null);
  if (!writerRef.current) writerRef.current = new KeyWriter(TX_KEY, setTrouble);
  const checkoutOpenRef = useRef(false);
  const payingRefsRef = useRef<Set<string>>(new Set());

  const [miningReady, setMiningReady] = useState(false);
  const [miningTrouble, setMiningTrouble] = useState<SaveTrouble>("none");
  const [mining, setMining] = useState<MiningState>(EMPTY_MINING);
  const [miningOpen, setMiningOpen] = useState(false);
  const miningRef = useRef<MiningState>(EMPTY_MINING);
  const miningLoadedRef = useRef(false);
  const usernameRef = useRef("");
  usernameRef.current = user?.username ?? "";
  const miningWriterRef = useRef<KeyWriter | null>(null);
  if (!miningWriterRef.current) miningWriterRef.current = new KeyWriter(MINING_KEY, setMiningTrouble);
  // A second copy of the Pioneer's mining progress, so a missing or damaged
  // main record can be rebuilt instead of silently starting from zero.
  const miningBackupWriterRef = useRef<KeyWriter | null>(null);
  if (!miningBackupWriterRef.current) miningBackupWriterRef.current = new KeyWriter(MINING_BACKUP_KEY, () => {});
  const miningConfirmedRef = useRef(false);
  const [miningRestoring, setMiningRestoring] = useState(true);
  const scheduleMiningBackup = useCallback(() => {
    miningBackupWriterRef.current?.schedule(() => miningToBlob(miningRef.current));
  }, []);
  // Casa Mining is stored under the Pioneer's own Pi account (not this
  // device, not a cross-app shared database). That storage is already tied
  // to their verified Pi identity, so it is reachable from any device they
  // sign in on — CasaPay just doesn't yet share it with other Casa apps.
  const [miningSyncing, setMiningSyncing] = useState(false);
  const [miningSyncFailed, setMiningSyncFailed] = useState(false);

  const [referralReady, setReferralReady] = useState(false);
  const [referralTrouble, setReferralTrouble] = useState<SaveTrouble>("none");
  const [referral, setReferral] = useState<ReferralState>(EMPTY_REFERRAL);
  const [referralOpen, setReferralOpen] = useState(false);
  const [incomingCode, setIncomingCode] = useState<string | null>(null);
  const referralRef = useRef<ReferralState>(EMPTY_REFERRAL);
  const referralLoadedRef = useRef(false);
  const referralWriterRef = useRef<KeyWriter | null>(null);
  if (!referralWriterRef.current) referralWriterRef.current = new KeyWriter(REFERRAL_KEY, setReferralTrouble);
  const [referralSyncing, setReferralSyncing] = useState(false);
  const [referralSyncFailed, setReferralSyncFailed] = useState(false);
  const registeredCodeRef = useRef(false);

  const [onboardingReady, setOnboardingReady] = useState(false);
  const [onboarding, setOnboarding] = useState(EMPTY_ONBOARDING);
  const onboardingRef = useRef(EMPTY_ONBOARDING);
  const onboardingLoadedRef = useRef(false);
  const onboardingWriterRef = useRef<KeyWriter | null>(null);
  if (!onboardingWriterRef.current) onboardingWriterRef.current = new KeyWriter(ONBOARDING_KEY, () => {});

  const [isOnline, setIsOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [pioneerTracking, setPioneerTracking] = useState<PioneerTrackingCount>({
    connected: false,
    uniquePioneers: null,
  });
  const reportedPioneerRef = useRef(false);

  const prevUsernameRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const load = async () => {
      if (loadedRef.current) {
        loadedRef.current = false;
        setReady(false);
        txRef.current = [];
        setTransactions([]);
      }
      try {
        const record = await pi.userState.get(TX_KEY);
        if (cancelled) return;
        const items = sanitizeTransactions(record?.blob ?? null);
        txRef.current = items;
        loadedRef.current = true;
        setTransactions(items);
        setLoadFailed(false);
        setReady(true);
      } catch {
        if (cancelled) return;
        attempt += 1;
        setLoadFailed(true);
        setReady(true);
        timer = setTimeout(load, Math.min(30000, 2000 * 1.8 ** attempt));
      }
    };
    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [user?.username]);

  useEffect(() => {
    let cancelled = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    // Show this Pioneer's mined CASA immediately from the copy on this
    // device, so the balance never depends on the backend being reachable.
    const uname = user?.username ?? "";
    const initial = loadLocalMining(uname) ?? EMPTY_MINING;
    miningRef.current = initial;
    miningLoadedRef.current = true;
    setMining(initial);
    setMiningReady(true);
    miningConfirmedRef.current = false;
    setMiningRestoring(!!uname);

    const load = async () => {
      try {
        const [record, backupRecord] = await Promise.all([
          pi.userState.get(MINING_KEY),
          pi.userState.get(MINING_BACKUP_KEY).catch(() => null),
        ]);
        if (cancelled) return;
        const primary = sanitizeMining(extractMiningBlob(record));
        const backup = sanitizeMining(extractMiningBlob(backupRecord));
        const remote = pickBetterMining(primary, backup);
        const merged = pickBetterMining(remote, miningRef.current);
        miningRef.current = merged;
        setMining(merged);
        saveLocalMining(uname, merged);
        if (merged !== primary) miningWriterRef.current?.schedule(() => miningToBlob(miningRef.current));
        if (merged !== backup && merged !== EMPTY_MINING) scheduleMiningBackup();
        miningConfirmedRef.current = true;
        setMiningRestoring(false);
      } catch {
        if (cancelled) return;
        attempt += 1;
        timer = setTimeout(load, Math.min(30000, 2000 * 1.8 ** attempt));
      }
    };
    if (uname) void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [user?.username]);

  useEffect(() => {
    let cancelled = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const load = async () => {
      if (referralLoadedRef.current) {
        referralLoadedRef.current = false;
        setReferralReady(false);
        registeredCodeRef.current = false;
        referralRef.current = EMPTY_REFERRAL;
        setReferral(EMPTY_REFERRAL);
      }
      try {
        const record = await pi.userState.get(REFERRAL_KEY);
        if (cancelled) return;
        const state = sanitizeReferral(extractReferralBlob(record));
        referralRef.current = state;
        referralLoadedRef.current = true;
        setReferral(state);
        setReferralReady(true);
      } catch {
        if (cancelled) return;
        attempt += 1;
        setReferralReady(true);
        timer = setTimeout(load, Math.min(30000, 2000 * 1.8 ** attempt));
      }
    };
    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [user?.username]);

  useEffect(() => {
    let cancelled = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const username = user?.username ?? "";
    const localKey = `casapay.onboarding.local.${username}`;
    const seenLocally = () => {
      try {
        return !!username && window.localStorage.getItem(localKey) === "1";
      } catch {
        return false;
      }
    };

    const load = async () => {
      if (onboardingLoadedRef.current) {
        onboardingLoadedRef.current = false;
      }
      // Device copy first: a returning Pioneer never sees the welcome screens again,
      // even if the account storage is slow or unreachable.
      if (seenLocally()) {
        const local = { seenAt: onboardingRef.current.seenAt || Date.now() };
        onboardingRef.current = local;
        setOnboarding(local);
      }
      setOnboardingReady(true);
      try {
        const record = await pi.userState.get(ONBOARDING_KEY);
        if (cancelled) return;
        const remote = sanitizeOnboarding(extractOnboardingBlob(record));
        const localSeen = seenLocally() || onboardingRef.current.seenAt > 0;
        const state = remote.seenAt > 0 || !localSeen ? remote : onboardingRef.current;
        onboardingRef.current = state;
        onboardingLoadedRef.current = true;
        setOnboarding(state);
        if (state.seenAt > 0) {
          try {
            window.localStorage.setItem(localKey, "1");
          } catch {
            // Device storage unavailable; account copy still applies.
          }
          if (remote.seenAt === 0) {
            onboardingWriterRef.current?.schedule(() => onboardingToBlob(onboardingRef.current));
            onboardingWriterRef.current?.flushNow();
          }
        }
      } catch {
        if (cancelled) return;
        attempt += 1;
        setOnboardingReady(true);
        timer = setTimeout(load, Math.min(30000, 2000 * 1.8 ** attempt));
      }
    };
    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [user?.username]);

  useEffect(() => {
    prevUsernameRef.current = user?.username ?? null;
  }, [user?.username]);

  useEffect(() => {
    // Welcome screens are a one-time save: make sure it still goes out even if the
    // app is closed (e.g. by an ad interstitial) right after the user taps through.
    const flush = () => onboardingWriterRef.current?.flushNow();
    const onVis = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    // If a mining save (starting, checking in, or a session finishing) is still
    // waiting to be confirmed when Pi Browser closes, make one last attempt to
    // get it out the door right now instead of leaving it for a timer that will
    // never get the chance to fire.
    const flush = () => miningWriterRef.current?.flushNow();
    const onVis = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    const update = () => setIsOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    const { handoff: h, error } = parseHandoff(window.location.search);
    if (h) {
      setHandoff(h);
      setCheckoutOpen(true);
    }
    if (error) setHandoffError(error);
    const ref = readIncomingCode(window.location.search);
    if (ref) setIncomingCode(ref);
  }, []);

  useEffect(() => {
    checkoutOpenRef.current = checkoutOpen;
  }, [checkoutOpen]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    const flush = () => {
      writerRef.current?.flushNow();
      referralWriterRef.current?.flushNow();
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const commit = useCallback((next: Transaction[]) => {
    txRef.current = next;
    setTransactions(next);
    if (loadedRef.current) writerRef.current?.schedule(() => transactionsToBlob(txRef.current));
  }, []);

  const upsert = useCallback(
    (tx: Transaction) => {
      const rest = txRef.current.filter((t) => t.id !== tx.id);
      commit([tx, ...rest].sort((a, b) => b.createdAt - a.createdAt));
      if (tx.status !== "pending") writerRef.current?.flushNow();
    },
    [commit],
  );

  const stripHandoffFromUrl = useCallback(() => {
    const url = new URL(window.location.href);
    let changed = false;
    for (const p of HANDOFF_PARAMS) {
      if (url.searchParams.has(p)) {
        url.searchParams.delete(p);
        changed = true;
      }
    }
    if (changed) window.history.replaceState(null, "", url.toString());
  }, []);

  const capabilityFor = useCallback(
    (h: Handoff): PaymentCapability => {
      const paid = txRef.current.find((t) => t.app === h.app && t.ref === h.ref && t.status === "success");
      if (paid) return { state: "already-paid", tx: paid };
      if (!h.productId) return { state: "custom-amount" };
      if (products === null) return sdk ? { state: "loading" } : { state: "no-sdk" };
      const product = products.find((p) => p.id === h.productId && p.is_active);
      if (!product) return { state: "not-in-catalog" };
      if (h.requestedAmount !== null && Math.abs(h.requestedAmount - product.price_in_pi) > 1e-7) {
        return { state: "amount-mismatch", product };
      }
      if (!sdk) return { state: "no-sdk" };
      return { state: "ready", product };
    },
    [products, sdk],
  );

  const runPayment = useCallback(
    async (base: Transaction): Promise<Transaction | null> => {
      if (!sdk) return null;
      const pending: Transaction = { ...base, status: "pending", failReason: "", updatedAt: Date.now() };
      upsert(pending);
      try {
        const result = await sdk.makePurchase(pending.productId);
        const done: Transaction = {
          ...pending,
          status: "success",
          paymentId: String(result.paymentId ?? ""),
          txid: String(result.txid ?? ""),
          updatedAt: Date.now(),
        };
        upsert(done);
        if (!checkoutOpenRef.current) setNotice({ tx: done });
        return done;
      } catch (err) {
        const failed: Transaction = {
          ...pending,
          status: "failed",
          failReason: failureReason(err),
          updatedAt: Date.now(),
        };
        upsert(failed);
        if (!checkoutOpenRef.current) setNotice({ tx: failed });
        return failed;
      }
    },
    [sdk, upsert],
  );

  const pay = useCallback(
    async (h: Handoff, product: Product) => {
      if (!loadedRef.current) return null;
      const lockKey = `${h.app}:${h.ref}`;
      if (payingRefsRef.current.has(lockKey)) return null;
      payingRefsRef.current.add(lockKey);
      try {
        const existing = txRef.current.find(
          (t) => t.app === h.app && t.ref === h.ref && t.status !== "success",
        );
        const base: Transaction = existing
          ? { ...existing, amount: product.price_in_pi, productId: product.id, returnUrl: h.returnUrl ?? existing.returnUrl }
          : {
              id: makeId(),
              app: h.app,
              kind: h.kind,
              ref: h.ref,
              description: h.description,
              payee: h.payee,
              amount: product.price_in_pi,
              productId: product.id,
              status: "pending",
              paymentId: "",
              txid: "",
              failReason: "",
              returnUrl: h.returnUrl ?? "",
              returnedAt: 0,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };
        return await runPayment(base);
      } finally {
        payingRefsRef.current.delete(lockKey);
      }
    },
    [runPayment],
  );

  const retry = useCallback(
    async (txId: string) => {
      const tx = txRef.current.find((t) => t.id === txId);
      if (!tx || tx.status === "success" || !loadedRef.current) return null;
      const lockKey = `${tx.app}:${tx.ref}`;
      if (payingRefsRef.current.has(lockKey)) return null;
      const product = products?.find((p) => p.id === tx.productId && p.is_active);
      if (!product) return null;
      payingRefsRef.current.add(lockKey);
      try {
        return await runPayment({ ...tx, amount: product.price_in_pi });
      } finally {
        payingRefsRef.current.delete(lockKey);
      }
    },
    [products, runPayment],
  );

  const cancelPending = useCallback(
    (txId: string) => {
      const tx = txRef.current.find((t) => t.id === txId);
      if (!tx || tx.status !== "pending") return;
      if (Date.now() - tx.updatedAt <= STALE_PENDING_MS) return;
      upsert({
        ...tx,
        status: "failed",
        failReason: "No confirmation ever arrived from Pi Network, so this payment was marked as not completed. No charge was confirmed.",
        updatedAt: Date.now(),
      });
    },
    [upsert],
  );

  const returnToApp = useCallback(
    async (txId: string): Promise<"sent" | "not-saved" | "no-link"> => {
      const tx = txRef.current.find((t) => t.id === txId);
      if (!tx) return "no-link";
      const url = buildReturnUrl(tx);
      if (!url) return "no-link";
      upsert({ ...tx, returnedAt: Date.now() });
      const saved = await writerRef.current!.idle(15000);
      if (!saved) return "not-saved";
      try {
        if (window.opener) {
          window.opener.postMessage(
            { type: "casapay:payment-status", status: tx.status, ref: tx.ref, app: tx.app, tx: tx.id, paymentId: tx.paymentId, txid: tx.txid },
            new URL(url).origin,
          );
        }
      } catch {
        // The originating app still receives the status through the return link.
      }
      window.location.href = url;
      return "sent";
    },
    [upsert],
  );

  const openCheckout = useCallback((h?: Handoff) => {
    if (h) setHandoff(h);
    setCheckoutOpen(true);
  }, []);

  const closeCheckout = useCallback(() => setCheckoutOpen(false), []);

  const dismissHandoff = useCallback(() => {
    setCheckoutOpen(false);
    setHandoff(null);
    setHandoffError(null);
    stripHandoffFromUrl();
  }, [stripHandoffFromUrl]);

  const listKeys = useCallback(async () => {
    try {
      return await pi.userState.keys();
    } catch {
      return [];
    }
  }, []);

  const deleteKey = useCallback(async (key: string) => {
    if (key === TX_KEY || key === MINING_KEY || key === MINING_BACKUP_KEY || key === REFERRAL_KEY) return false;
    try {
      await pi.userState.delete(key);
      writerRef.current?.flushNow();
      return true;
    } catch {
      return false;
    }
  }, []);

  const openMining = useCallback(() => setMiningOpen(true), []);
  const closeMining = useCallback(() => setMiningOpen(false), []);

  // Reflect the writer's own retry/failure state on the mining-specific
  // "sync failed" flag the Mining screen reads, since saving to the
  // Pioneer's account is the only persistence path now.
  useEffect(() => {
    setMiningSyncFailed(miningTrouble === "full");
    setMiningSyncing(miningTrouble === "retrying");
  }, [miningTrouble]);

  // Starting a session and checking in both wait for the Pioneer's account to
  // actually confirm the save before the screen shows it as done — so it can
  // never look like it worked when it silently didn't.
  const startMining = useCallback(async (): Promise<boolean> => {
    if (!miningLoadedRef.current || !miningConfirmedRef.current) return false;
    if (!canStartMining(miningRef.current)) return false;
    const next = startMiningSession(miningRef.current, Date.now());
    miningRef.current = next;
    setMining(next);
    saveLocalMining(usernameRef.current, next);
    setMiningSyncing(true);
    await miningWriterRef.current?.saveNow(() => miningToBlob(miningRef.current));
    scheduleMiningBackup();
    setMiningSyncing(false);
    setMiningSyncFailed(false);
    return true;
  }, [scheduleMiningBackup]);

  const checkInDaily = useCallback(async (): Promise<boolean> => {
    if (!miningLoadedRef.current || !miningConfirmedRef.current) return false;
    if (!canCheckIn(miningRef.current, Date.now())) return false;
    const next = checkInMining(miningRef.current, Date.now());
    miningRef.current = next;
    setMining(next);
    saveLocalMining(usernameRef.current, next);
    setMiningSyncing(true);
    await miningWriterRef.current?.saveNow(() => miningToBlob(miningRef.current));
    scheduleMiningBackup();
    setMiningSyncing(false);
    setMiningSyncFailed(false);
    return true;
  }, [scheduleMiningBackup]);

  // A finished session folds itself into the permanent balance automatically,
  // the moment its 24 hours are up — no "claim" tap required, matching how
  // Pi Network's own mining adds a finished session on its own. The earned
  // CASA is shown right away so the balance keeps climbing without a pause,
  // but it is only treated as settled once the Pioneer's account has actually
  // confirmed the save — the same guarantee already used for starting a
  // session and checking in. If that save does not go through before Pi
  // Browser closes, the account still holds the unfinished session exactly as
  // it was, so the next time it loads this same step safely finalizes it for
  // real, once, with no risk of double-counting the reward.
  const finalizingRef = useRef(false);
  const finalizeSessionNow = useCallback(async () => {
    if (finalizingRef.current) return;
    if (!miningLoadedRef.current) return;
    if (!isSessionReady(miningRef.current, Date.now())) return;
    finalizingRef.current = true;
    const next = finalizeMiningSession(miningRef.current, Date.now());
    miningRef.current = next;
    setMining(next);
    saveLocalMining(usernameRef.current, next);
    setMiningSyncing(true);
    await miningWriterRef.current?.saveNow(() => miningToBlob(miningRef.current));
    scheduleMiningBackup();
    setMiningSyncing(false);
    setMiningSyncFailed(false);
    finalizingRef.current = false;
  }, [scheduleMiningBackup]);

  useEffect(() => {
    if (!mining.session) return;
    const check = () => {
      void finalizeSessionNow();
    };
    check();
    const id = setInterval(check, 1000);
    return () => clearInterval(id);
  }, [mining.session, finalizeSessionNow]);

  const commitReferral = useCallback((next: ReferralState) => {
    referralRef.current = next;
    setReferral(next);
    if (referralLoadedRef.current) {
      referralWriterRef.current?.schedule(() => referralToBlob(referralRef.current));
      referralWriterRef.current?.flushNow();
    }
  }, []);

  const openReferral = useCallback(() => setReferralOpen(true), []);
  const closeReferral = useCallback(() => setReferralOpen(false), []);
  const clearIncomingCode = useCallback(() => setIncomingCode(null), []);

  const myReferralCode = useMemo(() => referralCodeFor(user?.username ?? ""), [user]);

  const refreshReferralStats = useCallback(() => {
    const username = user?.username ?? "";
    if (!username || !referralLoadedRef.current) return;
    setReferralSyncing(true);
    fetch(`/api/referral/stats?username=${encodeURIComponent(username)}`)
      .then((r) => r.json())
      .then((data) => {
        setReferralSyncFailed(false);
        if (data && typeof data.totalReferrals === "number") {
          commitReferral(applyVerifiedReferralCount(referralRef.current, data.totalReferrals, Date.now()));
        }
      })
      .catch(() => setReferralSyncFailed(true))
      .finally(() => setReferralSyncing(false));
  }, [commitReferral, user]);

  useEffect(() => {
    const username = user?.username ?? "";
    if (!username || !referralLoadedRef.current || registeredCodeRef.current) return;
    registeredCodeRef.current = true;
    fetch("/api/referral/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    })
      .catch(() => {})
      .finally(() => refreshReferralStats());
  }, [user, referralReady, refreshReferralStats]);

  useEffect(() => {
    if (!referralReady) return;
    const id = setInterval(refreshReferralStats, 60000);
    return () => clearInterval(id);
  }, [referralReady, refreshReferralStats]);

  const redeemReferralCode = useCallback(
    async (code: string): Promise<RedeemResult> => {
      const username = user?.username ?? "";
      if (!referralLoadedRef.current || !username) return { ok: false, reason: "invalid-format" };
      if (referralRef.current.redeemedCode) return { ok: false, reason: "already-redeemed" };
      const normalized = code.trim().toUpperCase();
      if (normalized === myReferralCode) return { ok: false, reason: "own-code" };
      try {
        const res = await fetch("/api/referral/redeem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: normalized, username }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          commitReferral({
            ...referralRef.current,
            redeemedCode: normalized,
            redeemedAt: Date.now(),
            welcomeBonus: referralRef.current.welcomeBonus + WELCOME_BONUS,
          });
          return { ok: true, state: referralRef.current };
        }
        const reason = data?.error as string | undefined;
        if (reason === "already_redeemed") return { ok: false, reason: "already-redeemed" };
        if (reason === "own_code") return { ok: false, reason: "own-code" };
        if (reason === "not_found") return { ok: false, reason: "not-found" };
        if (reason === "unavailable" || res.status === 503) return { ok: false, reason: "unavailable" };
        return { ok: false, reason: "server-error" };
      } catch {
        return { ok: false, reason: "unavailable" };
      }
    },
    [commitReferral, myReferralCode, user],
  );

  const recordReferralShare = useCallback(() => {
    if (!referralLoadedRef.current) return;
    commitReferral(recordShareState(referralRef.current));
  }, [commitReferral]);

  const dismissNotice = useCallback(() => setNotice(null), []);
  const openCapabilities = useCallback(() => setCapabilitiesOpen(true), []);
  const closeCapabilities = useCallback(() => setCapabilitiesOpen(false), []);
  const openRequest = useCallback(() => setRequestOpen(true), []);
  const closeRequest = useCallback(() => setRequestOpen(false), []);
  const openSecurity = useCallback(() => setSecurityOpen(true), []);
  const closeSecurity = useCallback(() => setSecurityOpen(false), []);

  const flagIssue = useCallback(
    (txId: string, note: string) => {
      const tx = txRef.current.find((t) => t.id === txId);
      if (!tx) return;
      upsert({ ...tx, issueNote: note.trim().slice(0, 240), issueFlaggedAt: Date.now() });
    },
    [upsert],
  );

  const clearIssue = useCallback(
    (txId: string) => {
      const tx = txRef.current.find((t) => t.id === txId);
      if (!tx) return;
      upsert({ ...tx, issueNote: "", issueFlaggedAt: 0 });
    },
    [upsert],
  );

  const syncNow = useCallback(async () => {
    setSyncing(true);
    setIsOnline(navigator.onLine);
    refreshReferralStats();
    writerRef.current?.flushNow();
    miningWriterRef.current?.flushNow();
    referralWriterRef.current?.flushNow();
    setNow(Date.now());
    await new Promise((r) => setTimeout(r, 700));
    setSyncing(false);
  }, [refreshReferralStats]);

  const commitOnboarding = useCallback((next: typeof EMPTY_ONBOARDING) => {
    onboardingRef.current = next;
    setOnboarding(next);
    if (next.seenAt > 0 && user?.username) {
      try {
        window.localStorage.setItem(`casapay.onboarding.local.${user.username}`, "1");
      } catch {
        // Device storage unavailable; account copy is still attempted below.
      }
    }
    if (onboardingLoadedRef.current) {
      onboardingWriterRef.current?.schedule(() => onboardingToBlob(onboardingRef.current));
      // Seeing the welcome screens is a one-time, critical save: push it out right away
      // instead of waiting for the normal debounce, so it lands even if the app
      // closes (e.g. an ad interstitial) a moment after the user taps through.
      onboardingWriterRef.current?.flushNow();
    }
  }, [user?.username]);

  const markOnboardingSeen = useCallback(() => {
    if (onboardingRef.current.seenAt) return;
    commitOnboarding({ seenAt: Date.now() });
  }, [commitOnboarding]);

  const refreshPioneerCount = useCallback(() => {
    fetch("/api/pioneer-tracking/count")
      .then((r) => r.json())
      .then((data) => {
        setPioneerTracking({
          connected: Boolean(data?.connected),
          uniquePioneers: typeof data?.uniquePioneers === "number" ? data.uniquePioneers : null,
        });
      })
      .catch(() => setPioneerTracking({ connected: false, uniquePioneers: null }));
  }, []);

  useEffect(() => {
    const username = user?.username ?? "";
    if (!username || reportedPioneerRef.current) return;
    reportedPioneerRef.current = true;
    fetch("/api/pioneer-tracking/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pioneerId: username }),
    })
      .catch(() => {})
      .finally(refreshPioneerCount);
  }, [user, refreshPioneerCount]);

  const value = useMemo<CasaPayContextValue>(
    () => ({
      ready,
      miningRestoring,
      loadFailed,
      trouble,
      now,
      username: user?.username ?? "",
      transactions,
      tab,
      setTab,
      handoff,
      handoffError,
      checkoutOpen,
      openCheckout,
      closeCheckout,
      dismissHandoff,
      openTxId,
      openTx: setOpenTxId,
      products,
      capabilityFor,
      pay,
      retry,
      cancelPending,
      returnToApp,
      listKeys,
      deleteKey,
      notice,
      dismissNotice,
      capabilitiesOpen,
      openCapabilities,
      closeCapabilities,
      miningReady,
      miningTrouble,
      mining,
      miningOpen,
      openMining,
      closeMining,
      startMining,
      checkInDaily,
      miningSyncing,
      miningSyncFailed,
      referralReady,
      referralTrouble,
      referral,
      myReferralCode,
      incomingCode,
      clearIncomingCode,
      referralOpen,
      openReferral,
      closeReferral,
      redeemReferralCode,
      recordReferralShare,
      referralSyncing,
      referralSyncFailed,
      refreshReferralStats,
      flagIssue,
      clearIssue,
      isOnline,
      syncing,
      syncNow,
      onboardingReady,
      onboardingSeen: onboarding.seenAt > 0,
      markOnboardingSeen,
      pioneerTracking,
      requestOpen,
      openRequest,
      closeRequest,
      securityOpen,
      openSecurity,
      closeSecurity,
    }),
    [
      ready,
      miningRestoring,
      loadFailed,
      trouble,
      now,
      user,
      transactions,
      tab,
      handoff,
      handoffError,
      checkoutOpen,
      openCheckout,
      closeCheckout,
      dismissHandoff,
      openTxId,
      products,
      capabilityFor,
      pay,
      retry,
      cancelPending,
      returnToApp,
      listKeys,
      deleteKey,
      notice,
      dismissNotice,
      capabilitiesOpen,
      openCapabilities,
      closeCapabilities,
      miningReady,
      miningTrouble,
      mining,
      miningOpen,
      openMining,
      closeMining,
      startMining,
      checkInDaily,
      miningSyncing,
      miningSyncFailed,
      referralReady,
      referralTrouble,
      referral,
      myReferralCode,
      incomingCode,
      clearIncomingCode,
      referralOpen,
      openReferral,
      closeReferral,
      redeemReferralCode,
      recordReferralShare,
      referralSyncing,
      referralSyncFailed,
      refreshReferralStats,
      flagIssue,
      clearIssue,
      isOnline,
      syncing,
      syncNow,
      onboardingReady,
      onboarding,
      markOnboardingSeen,
      pioneerTracking,
      requestOpen,
      openRequest,
      closeRequest,
      securityOpen,
      openSecurity,
      closeSecurity,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCasaPay() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCasaPay must be used within CasaPayProvider");
  return ctx;
}
