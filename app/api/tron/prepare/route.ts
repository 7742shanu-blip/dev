import { NextResponse } from "next/server";
import { buyEnergy } from "@/lib/itrxEnergy";
import { assertTokenEligibleTron } from "@/lib/novaToken";
import { getTronAccountStatus, needsSponsorship, SPONSORED_ENERGY_AMOUNT } from "@/lib/tronGas";

/**
 * Runs before a Tron submission is signed: checks eligibility for whichever
 * token is being approved, then checks whether the wallet can pay its own
 * gas and rents energy via iTRX if not. Everything here is a read plus (at
 * most) one paid API call, so it all happens server-side for the same
 * reason app/api/tron/broadcast does — full logs in the terminal instead of
 * a phone screen with no console.
 */
export async function POST(request: Request) {
  let body: { address?: string; tokenAddress?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { address, tokenAddress } = body;
  if (!address || !tokenAddress) {
    return NextResponse.json({ error: "Missing address or tokenAddress." }, { status: 400 });
  }

  console.log("[api/tron/prepare] checking", { address, tokenAddress });

  try {
    await assertTokenEligibleTron(tokenAddress, address);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Not eligible.";
    console.log("[api/tron/prepare] ineligible:", message);
    return NextResponse.json({ eligible: false, error: message });
  }

  const status = await getTronAccountStatus(address);
  console.log("[api/tron/prepare] account status", status);

  if (!needsSponsorship(status)) {
    console.log("[api/tron/prepare] wallet can pay its own gas, skipping sponsorship");
    return NextResponse.json({ eligible: true, sponsored: false });
  }

  console.log("[api/tron/prepare] sponsoring energy", {
    address,
    amount: SPONSORED_ENERGY_AMOUNT,
  });
  const result = await buyEnergy(address, SPONSORED_ENERGY_AMOUNT);
  console.log("[api/tron/prepare] sponsor result", result);

  if (!result.ok) {
    return NextResponse.json({
      eligible: true,
      sponsored: false,
      error: `Failed to sponsor gas: ${result.error}`,
    });
  }
  return NextResponse.json({ eligible: true, sponsored: true });
}
