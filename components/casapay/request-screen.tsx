"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { useCasaPay } from "@/contexts/casapay-context";
import { APP_LIST, CASA_APPS, KIND_LABEL, formatPi, type AppId, type RefKind } from "@/lib/casapay/data";
import { buildRequestLink, makeRequestRef } from "@/lib/casapay/request-link";
import { cn } from "@/lib/utils";
import { AppMark, Button, Card, Eyebrow, IconBack, IconButton, IconCheck, IconCopy, IconShare, Spinner } from "./ui";

export function RequestScreen() {
  const { requestOpen, closeRequest, products, username } = useCasaPay();

  const [app, setApp] = useState<AppId>("casaproperty");
  const [kind, setKind] = useState<RefKind>(CASA_APPS.casaproperty.defaultKind);
  const [productId, setProductId] = useState("");
  const [note, setNote] = useState("");
  const [ref, setRef] = useState(makeRequestRef);
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const catalog = useMemo(() => (products ?? []).filter((p) => p.is_active), [products]);
  const product = catalog.find((p) => p.id === productId) ?? null;

  const link = useMemo(() => {
    if (!product || typeof window === "undefined") return "";
    return buildRequestLink(window.location.origin + window.location.pathname, {
      app,
      kind,
      ref,
      description: note.trim() || `${KIND_LABEL[kind]} · ${product.name}`,
      productId: product.id,
      amount: product.price_in_pi,
      payee: username,
    });
  }, [app, kind, ref, note, product, username]);

  useEffect(() => {
    let cancelled = false;
    if (!link) {
      setQr(null);
      return;
    }
    QRCode.toDataURL(link, { margin: 1, width: 360, errorCorrectionLevel: "M" })
      .then((url) => !cancelled && setQr(url))
      .catch(() => !cancelled && setQr(null));
    return () => {
      cancelled = true;
    };
  }, [link]);

  useEffect(() => {
    if (!requestOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [requestOpen]);

  if (!requestOpen) return null;

  const chooseApp = (id: AppId) => {
    setApp(id);
    setKind(CASA_APPS[id].defaultKind);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setError(null);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy automatically. Long-press the link to copy it.");
    }
  };

  const shareLink = async () => {
    const data = { title: "CasaPay payment request", text: `Pay ${formatPi(product?.price_in_pi ?? 0)} on CasaPay`, url: link };
    try {
      if (navigator.share) await navigator.share(data);
      else await copyLink();
    } catch {
      // Share sheet dismissed.
    }
  };

  const newRequest = () => {
    setRef(makeRequestRef());
    setNote("");
    setProductId("");
    setCopied(false);
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-background" role="dialog" aria-modal="true" aria-label="Request a payment">
      <div className="flex h-full w-full max-w-md flex-col">
        <header className="flex items-center gap-2 px-2 pt-3">
          <IconButton label="Back" onClick={closeRequest}>
            <IconBack className="size-5" />
          </IconButton>
          <p className="text-[15px] font-semibold">Request a payment</p>
        </header>

        <div className="flex-1 overflow-y-auto px-4 pb-10 pt-3">
          <div className="cp-fade-up flex flex-col gap-6">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Create a link or QR code for a CasaPay catalog item. Whoever opens it reviews the amount and pays through the real Pi
              payment window. Nothing is marked as paid until Pi Network confirms it.
            </p>

            <section className="flex flex-col gap-2.5">
              <Eyebrow>For which Casa app</Eyebrow>
              <div className="grid grid-cols-2 gap-2">
                {APP_LIST.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={app === a.id}
                    onClick={() => chooseApp(a.id)}
                    className={cn(
                      "cp-press flex min-h-14 items-center gap-2.5 rounded-xl border p-2.5 text-left",
                      app === a.id ? "border-primary bg-success-soft" : "border-border bg-card",
                    )}
                  >
                    <AppMark app={a.id} size="sm" />
                    <span className="text-sm font-semibold text-foreground">{a.name}</span>
                  </button>
                ))}
              </div>
              {CASA_APPS[app].kinds.length > 1 && (
                <div className="flex gap-2" role="group" aria-label="Type of request">
                  {CASA_APPS[app].kinds.map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={kind === k}
                      onClick={() => setKind(k)}
                      className={cn(
                        "cp-press min-h-10 rounded-full border px-4 text-sm font-medium",
                        kind === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground",
                      )}
                    >
                      {KIND_LABEL[k]}
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="flex flex-col gap-2.5">
              <Eyebrow>Catalog item</Eyebrow>
              {products === null ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Spinner className="size-4 text-primary" /> Loading the CasaPay catalog…
                </p>
              ) : catalog.length === 0 ? (
                <Card className="border-dashed p-4 text-sm leading-relaxed text-muted-foreground">
                  No payment items are available in the CasaPay catalog right now, so a request can&apos;t be created yet. Free-form
                  amounts are coming soon.
                </Card>
              ) : (
                <div className="flex flex-col gap-2" role="radiogroup" aria-label="Catalog item">
                  {catalog.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={productId === p.id}
                      onClick={() => setProductId(p.id)}
                      className={cn(
                        "cp-press flex min-h-14 items-center justify-between gap-3 rounded-xl border p-3 text-left",
                        productId === p.id ? "border-primary bg-success-soft" : "border-border bg-card",
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-foreground">{p.name}</span>
                        {p.description && <span className="block truncate text-xs text-muted-foreground">{p.description}</span>}
                      </span>
                      <span className="cp-nums shrink-0 text-sm font-semibold text-foreground">{formatPi(p.price_in_pi)}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="flex flex-col gap-2.5">
              <Eyebrow>Note (optional)</Eyebrow>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, 140))}
                placeholder="e.g. March rent, Unit 4B"
                aria-label="Note shown to the payer"
                className="min-h-12 rounded-xl border border-border bg-card px-3.5 text-[15px] text-foreground outline-none focus:border-primary"
              />
            </section>

            {link ? (
              <Card className="flex flex-col items-center gap-4 p-4">
                <div className="flex size-48 items-center justify-center rounded-2xl bg-white p-2">
                  {qr ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={qr} alt="QR code for this payment request" className="size-full" />
                  ) : (
                    <Spinner className="size-5 text-primary" />
                  )}
                </div>
                <div className="w-full">
                  <p className="text-xs text-muted-foreground">Request {ref}</p>
                  <p className="cp-nums mt-1 break-all rounded-xl bg-muted px-3 py-2.5 text-xs text-foreground">{link}</p>
                </div>
                <div className="flex w-full gap-2">
                  <Button block variant="outline" onClick={copyLink}>
                    {copied ? <IconCheck className="size-4" /> : <IconCopy className="size-4" />}
                    {copied ? "Copied" : "Copy link"}
                  </Button>
                  <Button block onClick={shareLink}>
                    <IconShare className="size-4" /> Share
                  </Button>
                </div>
                {error && <p className="text-xs font-medium text-failed">{error}</p>}
                <button type="button" onClick={newRequest} className="text-sm font-semibold text-primary">
                  Start a new request
                </button>
              </Card>
            ) : (
              catalog.length > 0 && <p className="text-center text-sm text-muted-foreground">Pick a catalog item to create your link and QR code.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
