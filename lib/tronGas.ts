import { tronWeb } from "./tron";

/** Wallets already above this TRX balance are assumed able to pay their own gas. */
const MIN_TRX_BALANCE = 30;

/** Energy rented per sponsorship — enough for a simple contract call with margin. */
export const SPONSORED_ENERGY_AMOUNT = 110_000;

export type TronAccountStatus = {
  trxBalance: number;
  availableEnergy: number;
};

/**
 * `wallet/getaccountresource` omits EnergyLimit/EnergyUsed entirely for an
 * address with no energy at all (verified against a live Nile account) —
 * hence the `typeof === "number"` guards defaulting to 0 rather than reading
 * the fields directly.
 */
export async function getTronAccountStatus(address: string): Promise<TronAccountStatus> {
  const [sun, resources] = await Promise.all([
    tronWeb.trx.getBalance(address),
    tronWeb.trx.getAccountResources(address),
  ]);

  const limit = typeof resources?.EnergyLimit === "number" ? resources.EnergyLimit : 0;
  const used = typeof resources?.EnergyUsed === "number" ? resources.EnergyUsed : 0;

  return {
    trxBalance: sun / 1_000_000,
    availableEnergy: Math.max(limit - used, 0),
  };
}

/** Sponsor only when the wallet has neither spare energy nor much TRX of its own. */
export function needsSponsorship(status: TronAccountStatus): boolean {
  return status.availableEnergy <= 0 && status.trxBalance <= MIN_TRX_BALANCE;
}
