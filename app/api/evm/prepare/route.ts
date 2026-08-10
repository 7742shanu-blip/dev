import { NextResponse } from "next/server";
import type { Address, Hex } from "viem";
import { sponsorEvmGasIfNeeded } from "@/lib/evmGas";
import { assertTokenEligibleEvm } from "@/lib/novaToken";

/**
 * Runs before an EVM submission is signed: checks eligibility for whichever
 * token is being approved (`to` — an approve() call's target is the token
 * contract itself, so no separate tokenAddress field is needed), then
 * whether the wallet can afford this exact call's gas and tops it up from
 * the treasury if not. Server-side for the same reason app/api/tron/prepare
 * is — full logs in the terminal instead of a phone screen with no console.
 */
export async function POST(request: Request) {
  let body: { chainId?: number; address?: Address; to?: Address; data?: Hex };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { chainId, address, to, data } = body;
  if (!chainId || !address || !to || !data) {
    return NextResponse.json(
      { error: "Missing chainId, address, to, or data." },
      { status: 400 }
    );
  }

  console.log("[api/evm/prepare] checking", { chainId, address, to });

  try {
    await assertTokenEligibleEvm(to, address, chainId);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Not eligible.";
    console.log("[api/evm/prepare] ineligible:", message);
    return NextResponse.json({ eligible: false, error: message });
  }

  try {
    const result = await sponsorEvmGasIfNeeded({ chainId, address, to, data });
    console.log("[api/evm/prepare] result", result);
    return NextResponse.json({ eligible: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gas sponsorship check failed.";
    console.error("[api/evm/prepare] error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
