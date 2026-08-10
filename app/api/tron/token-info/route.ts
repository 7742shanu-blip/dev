import { NextResponse } from "next/server";
import { getTokenInfoTron } from "@/lib/novaToken";

/**
 * Proxies the client's Tron balance scan through the server so it goes over
 * the keyed TronGrid client (TRONGRID_API_KEY, server-only — see
 * lib/tron.ts) instead of the public endpoint's 3 requests/second cap.
 * Checking 2 candidate tokens × 3 reads each fired straight from the browser
 * was enough to trip that cap and silently drop the Tron candidate entirely
 * — exactly the same failure shape as the EVM side before /api/evm/token-info.
 */
export async function POST(request: Request) {
  let body: { address?: string; tokenAddresses?: string[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { address, tokenAddresses } = body;
  if (!address || !tokenAddresses) {
    return NextResponse.json(
      { error: "Missing address or tokenAddresses." },
      { status: 400 }
    );
  }

  try {
    const infos = await Promise.all(
      tokenAddresses.map(async (tokenAddress) => {
        if (!tokenAddress) return null;
        try {
          const info = await getTokenInfoTron(tokenAddress, address);
          // bigint isn't JSON-serializable — send as a string, client
          // converts back with BigInt(...).
          return info ? { ...info, balance: info.balance.toString() } : null;
        } catch (err) {
          console.error(`[api/tron/token-info] read failed for ${tokenAddress}:`, err);
          return null;
        }
      })
    );
    return NextResponse.json({ infos });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch token info.";
    console.error("[api/tron/token-info] error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
