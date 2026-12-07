import { PIONEER_TRACKING_APP_ID } from "@/lib/casapay/pioneer-tracking";

/**
 * Reports that a Pioneer opened CasaPay to the centralized CasaLoop Pioneer
 * Usage Tracking system, once that system's address is configured.
 *
 * This route deliberately does NOT keep its own record of usage anywhere —
 * it is a thin, stateless forwarder. Pioneer ID + App ID is the unique key
 * the *shared* system uses to dedupe repeat visits; CasaPay just sends the
 * event every time and lets that system decide first-use vs. repeat-use.
 *
 * If the shared system isn't configured yet, this quietly reports
 * `connected: false` and never blocks or slows down normal app usage.
 */
export async function POST(req: Request) {
  let pioneerId = "";
  try {
    const body = await req.json();
    pioneerId = typeof body?.pioneerId === "string" ? body.pioneerId.trim() : "";
  } catch {
    return Response.json({ connected: false }, { status: 400 });
  }
  if (!pioneerId) return Response.json({ connected: false }, { status: 400 });

  const base = process.env.CASALOOP_TRACKING_API_URL;
  if (!base) return Response.json({ connected: false });

  const payload = {
    pioneerId,
    appId: PIONEER_TRACKING_APP_ID,
    timestamp: new Date().toISOString(),
  };

  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (process.env.CASALOOP_TRACKING_API_KEY) {
      headers.Authorization = `Bearer ${process.env.CASALOOP_TRACKING_API_KEY}`;
    }
    const res = await fetch(`${base.replace(/\/$/, "")}/usage`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(6000),
    });
    return Response.json({ connected: res.ok });
  } catch {
    return Response.json({ connected: false });
  }
}
