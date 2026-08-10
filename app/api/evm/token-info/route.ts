import { NextResponse } from "next/server";
import type { Address } from "viem";
import { getTokensInfoEvm } from "@/lib/novaToken";

/**
 * Proxies the client's balance scan through the server so it goes over the
 * dedicated Alchemy RPC (EVM_RPC_URL_*, server-only — see lib/novaToken.ts's
 * getTransport) instead of each chain's shared public RPC, which is what
 * silently dropped a real balance under request-volume rate limiting before
 * (see the multicall fix in lib/novaToken.ts). The key stays server-side;
 * only the decoded result crosses to the browser.
 */
export async function POST(request: Request) {
  let body: { chainId?: number; address?: Address; tokenAddresses?: (Address | "")[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { chainId, address, tokenAddresses } = body;
  if (!chainId || !address || !tokenAddresses) {
    return NextResponse.json(
      { error: "Missing chainId, address, or tokenAddresses." },
      { status: 400 }
    );
  }

  try {
    const infos = await getTokensInfoEvm(tokenAddresses, address, chainId);
    // bigint isn't JSON-serializable — send balances as strings and let the
    // client convert back with BigInt(...).
    return NextResponse.json({
      infos: infos.map((info) => (info ? { ...info, balance: info.balance.toString() } : null)),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch token info.";
    console.error("[api/evm/token-info] error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
