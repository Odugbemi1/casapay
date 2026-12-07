import { NextResponse } from "next/server";
import { getDb, isDbConfigured } from "@/lib/db";
import { normalizeUsername, referralCodeFor } from "@/lib/casapay/referral";

export const runtime = "nodejs";

/**
 * Registers (or confirms) this Pioneer's own code -> username mapping in the
 * shared record book, so other Pioneers redeeming it can be matched back to
 * this account. Idempotent: the code is deterministic from the username, so
 * calling this repeatedly for the same account is a harmless no-op.
 */
export async function POST(req: Request) {
  try {
    if (!isDbConfigured()) {
      return NextResponse.json({ ok: false, unavailable: true });
    }
    const body = await req.json().catch(() => null);
    const username = normalizeUsername((body as Record<string, unknown> | null)?.username);
    if (!username) {
      return NextResponse.json({ error: "missing_username" }, { status: 400 });
    }
    const sql = await getDb();
    if (!sql) return NextResponse.json({ ok: false, unavailable: true });
    const code = referralCodeFor(username);
    await sql`
      INSERT INTO casapay_referral_codes (code, username)
      VALUES (${code}, ${username})
      ON CONFLICT (code) DO NOTHING
    `;
    return NextResponse.json({ ok: true, code });
  } catch (err) {
    console.log("[v0] referral register error", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
