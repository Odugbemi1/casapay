import { PIONEER_TRACKING_APP_ID } from "@/lib/casapay/pioneer-tracking";

/**
 * Asks the centralized CasaLoop Pioneer Usage Tracking system how many
 * distinct Pioneers have used CasaPay. Returns `connected: false` whenever
 * that system isn't configured or doesn't answer — CasaPay never estimates
 * or fabricates this number itself.
 */
export async function GET() {
  const base = process.env.CASALOOP_TRACKING_API_URL;
  if (!base) return Response.json({ connected: false, uniquePioneers: null });

  try {
    const headers: Record<string, string> = {};
    if (process.env.CASALOOP_TRACKING_API_KEY) {
      headers.Authorization = `Bearer ${process.env.CASALOOP_TRACKING_API_KEY}`;
    }
    const res = await fetch(
      `${base.replace(/\/$/, "")}/usage/count?appId=${encodeURIComponent(PIONEER_TRACKING_APP_ID)}`,
      { headers, signal: AbortSignal.timeout(6000) },
    );
    if (!res.ok) return Response.json({ connected: false, uniquePioneers: null });
    const data = await res.json().catch(() => null);
    const raw = data?.uniquePioneers ?? data?.unique ?? data?.count ?? data?.total;
    const n = typeof raw === "number" && Number.isFinite(raw) ? raw : null;
    if (n === null) return Response.json({ connected: false, uniquePioneers: null });
    return Response.json({ connected: true, uniquePioneers: n });
  } catch {
    return Response.json({ connected: false, uniquePioneers: null });
  }
}
