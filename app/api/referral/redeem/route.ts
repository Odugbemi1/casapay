import { NextResponse } from "next/server";
import { getDb, isDbConfigured } from "@/lib/db";
import { normalizeCode, normalizeUsername } from "@/lib/casapay/referral";

export const runtime = "nodejs";

/**
 * Records one genuine redemption in the shared record book: this account
 * used that code. Fraud/abuse guards, enforced server-side (not just in the
 * UI) so they can't be bypassed:
 *  - self-referral: the code must not belong to the same account redeeming it
 *  - one redemption ever per account: enforced by a UNIQUE constraint on the
 *    redeemed account, so the same account can never be counted twice, for
 *    the same or a different code, even from a retried/duplicated request
 *  - unknown code: only codes previously registered by their real owner
 *    (see /register) are accepted
 */
export async function POST(req: Request) {
  try {
    if (!isDbConfigured()) {
      return NextResponse.json({ error: "unavailable" }, { status: 503 });
    }
    const body = await req.json().catch(() => null);
    const b = body as Record<string, unknown> | null;
    const username = normalizeUsername(b?.username);
    const code = normalizeCode(String(b?.code ?? ""));
    if (!username) return NextResponse.json({ error: "missing_username" }, { status: 400 });
    if (!code) return NextResponse.json({ error: "invalid_code" }, { status: 400 });

    const sql = await getDb();
    if (!sql) return NextResponse.json({ error: "unavailable" }, { status: 503 });

    const codeRows = await sql`SELECT username FROM casapay_referral_codes WHERE code = ${code} LIMIT 1`;
    const referrerUsername = codeRows[0]?.username as string | undefined;
    if (!referrerUsername) return NextResponse.json({ error: "not_found" }, { status: 404 });
    if (referrerUsername === username) return NextResponse.json({ error: "own_code" }, { status: 400 });

    const existing = await sql`
      SELECT id FROM casapay_referral_redemptions WHERE referred_username = ${username} LIMIT 1
    `;
    if (existing.length > 0) return NextResponse.json({ error: "already_redeemed" }, { status: 409 });

    try {
      await sql`
        INSERT INTO casapay_referral_redemptions (code, referrer_username, referred_username)
        VALUES (${code}, ${referrerUsername}, ${username})
      `;
    } catch (err) {
      if (String((err as Error)?.message ?? "").toLowerCase().includes("duplicate")) {
        return NextResponse.json({ error: "already_redeemed" }, { status: 409 });
      }
      throw err;
    }

    return NextResponse.json({ ok: true, referrerUsername });
  } catch (err) {
    console.log("[v0] referral redeem error", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
