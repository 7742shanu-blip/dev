import crypto from "node:crypto";
import { TRON_RPC_NETWORK } from "./tron";

// Server-only: reads process.env.ITRX_API_KEY_*/SECRET_* (no NEXT_PUBLIC_
// prefix). Never import this from client-facing code — importing it from a
// "use client" component or anything storePoint.ts's client callers pull in
// would bundle these env reads (and the intent, if not the values) into the
// browser. Only app/api/tron/**/route.ts should import this file.

const MAINNET_URL = "https://itrx.io/api/v1/frontend/order";
const TESTNET_URL = "https://nile.itrx.io/api/v1/frontend/order";

export type BuyEnergyResult =
  | { ok: true; data: unknown }
  | { ok: false; error: string; details?: unknown };

/** JSON.stringify with a sorted-key replacer — the exact string iTRX expects the HMAC to cover. */
function sortedJson(data: Record<string, unknown>): string {
  return JSON.stringify(data, Object.keys(data).sort());
}

/**
 * Rents `energyAmount` of TRON energy for `address` via iTRX
 * (https://itrx.io), so it can afford a contract call it otherwise couldn't.
 * Network (testnet vs mainnet) follows TRON_RPC_NETWORK — the same setting
 * that decides where transactions are built and broadcast.
 */
export async function buyEnergy(address: string, energyAmount: number): Promise<BuyEnergyResult> {
  const isTestnet = !TRON_RPC_NETWORK.isMainnet;
  const apiKey = isTestnet ? process.env.ITRX_API_KEY_TESTNET : process.env.ITRX_API_KEY_MAINNET;
  const apiSecret = isTestnet
    ? process.env.ITRX_API_SECRET_TESTNET
    : process.env.ITRX_API_SECRET_MAINNET;

  if (!apiKey || !apiSecret) {
    return {
      ok: false,
      error: `Missing iTRX credentials for ${isTestnet ? "testnet" : "mainnet"} — set ITRX_API_KEY_${
        isTestnet ? "TESTNET" : "MAINNET"
      } and ITRX_API_SECRET_${isTestnet ? "TESTNET" : "MAINNET"} in .env.local.`,
    };
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const data = { energy_amount: energyAmount, period: "1H", active: 1, receive_address: address };
  const jsonData = sortedJson(data);
  const signature = crypto
    .createHmac("sha256", apiSecret)
    .update(`${timestamp}&${jsonData}`)
    .digest("hex");

  const url = isTestnet ? TESTNET_URL : MAINNET_URL;
  console.log("[itrx] requesting energy order", { url, address, energyAmount, isTestnet });

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "API-KEY": apiKey,
        TIMESTAMP: timestamp,
        SIGNATURE: signature,
        "Content-Type": "application/json",
      },
      body: jsonData,
    });
    const resData = await res.json();
    console.log("[itrx] response", res.status, JSON.stringify(resData).slice(0, 500));

    if (!res.ok) {
      return { ok: false, error: "iTRX rejected the energy order.", details: resData };
    }
    return { ok: true, data: resData };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Request to iTRX failed.";
    console.error("[itrx] request error:", message);
    return { ok: false, error: message };
  }
}
