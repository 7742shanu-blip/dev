import { NextResponse } from "next/server";
import { buyEnergy } from "@/lib/itrxEnergy";
import { SPONSORED_ENERGY_AMOUNT } from "@/lib/tronGas";

/**
 * Standalone endpoint for renting energy directly — e.g. to test the iTRX
 * integration in isolation. The actual submit flow goes through
 * /api/tron/prepare instead, which decides *whether* sponsorship is needed
 * before calling the same underlying buyEnergy().
 */
export async function POST(request: Request) {
  let body: { address?: string; energyAmount?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { address, energyAmount = SPONSORED_ENERGY_AMOUNT } = body;
  if (!address) {
    return NextResponse.json({ error: "Missing address." }, { status: 400 });
  }

  const result = await buyEnergy(address, energyAmount);
  if (!result.ok) {
    return NextResponse.json({ error: result.error, details: result.details }, { status: 502 });
  }
  return NextResponse.json(result.data);
}
