import { NextResponse } from "next/server";
import { getDb, isDbConfigured } from "@/lib/db";
import { normalizeUsername } from "@/lib/casapay/referral";

export const runtime = "nodejs";

/**
 * Returns how many distinct, real accounts have redeemed this Pioneer's own
 * code, counted from the shared record book (never from anything the caller
 * self-reports). This is the verified number the app credits rewards from.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const username = normalizeUsername(searchParams.get("username"));
    if (!username) return NextResponse.json({ error: "missing_username" }, { status: 400 });
    if (!isDbConfigured()) {
      return NextResponse.json({ ok: true, unavailable: true, totalReferrals: 0 });
    }
    const sql = await getDb();
    if (!sql) return NextResponse.json({ ok: true, unavailable: true, totalReferrals: 0 });
    const rows = await sql`
      SELECT COUNT(*)::int AS count FROM casapay_referral_redemptions WHERE referrer_username = ${username}
    `;
    const totalReferrals = Number(rows[0]?.count ?? 0);
    return NextResponse.json({ ok: true, totalReferrals });
  } catch (err) {
    console.log("[v0] referral stats error", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
