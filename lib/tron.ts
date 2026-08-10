import { TronWeb } from "tronweb";

export type TronNetworkName = "nile" | "mainnet";

type TronNetwork = {
  name: TronNetworkName;
  /** TronLink / CAIP-2 chain id. */
  chainId: string;
  fullHost: string;
  explorerTx: (hash: string) => string;
  label: string;
  /** Whether transactions here cost real money. */
  isMainnet: boolean;
};

export const TRON_NETWORKS: Record<TronNetworkName, TronNetwork> = {
  nile: {
    name: "nile",
    chainId: "0xcd8690dc",
    fullHost: "https://nile.trongrid.io",
    explorerTx: (h) => `https://nile.tronscan.org/#/transaction/${h}`,
    label: "Tron Nile Testnet",
    isMainnet: false,
  },
  mainnet: {
    name: "mainnet",
    chainId: "0x2b6653dc",
    fullHost: "https://api.trongrid.io",
    explorerTx: (h) => `https://tronscan.org/#/transaction/${h}`,
    label: "Tron Mainnet",
    isMainnet: true,
  },
};

export function tronCaip2(name: TronNetworkName): string {
  return `tron:${TRON_NETWORKS[name].chainId}`;
}

/** Reverse lookup: which known network a granted CAIP-2 id belongs to. */
export function tronNetworkFromCaip2(caip2: string | null): TronNetwork | undefined {
  return Object.values(TRON_NETWORKS).find((n) => tronCaip2(n.name) === caip2);
}

function pick(value: string | undefined, fallback: TronNetworkName): TronNetwork {
  return TRON_NETWORKS[value === "mainnet" ? "mainnet" : value === "nile" ? "nile" : fallback];
}

/**
 * Where TronWeb builds and broadcasts transactions.
 *
 * We control this end-to-end, so it can point at Nile even if the connected
 * wallet ends up signing under a different chain scope — Tron addresses are
 * identical across networks, and a Tron transaction carries no chain id (it
 * references a recent block hash instead), so a signature is valid regardless
 * of which chain the wallet thought it was signing for.
 */
export const TRON_RPC_NETWORK = pick(process.env.NEXT_PUBLIC_TRON_NETWORK, "nile");

/**
 * TronGrid's public endpoint without a key caps out at 3 requests/second —
 * shared across every request this whole Vercel deployment makes, not per
 * user. A single /api/tron/prepare call alone fires 5 TronGrid requests
 * (eligibility: balanceOf+symbol+decimals, then account status:
 * getBalance+getAccountResources), so it doesn't take much concurrent
 * traffic to trip the 429 TronGrid's own error message points at
 * ("recommended to authenticate with an API Key").
 *
 * No NEXT_PUBLIC_ prefix — this stays server-only. This module is also
 * imported client-side (Tron balance scanning, transaction building before
 * a WalletConnect signature), where the env var is simply unavailable and
 * `tronWeb` falls back to the unauthenticated client, same as
 * lib/novaToken.ts's getTransport pattern for the EVM side.
 */
const TRONGRID_API_KEY = process.env.TRONGRID_API_KEY;

export const tronWeb = new TronWeb({
  fullHost: TRON_RPC_NETWORK.fullHost,
  headers: TRONGRID_API_KEY ? { "TRON-PRO-API-KEY": TRONGRID_API_KEY } : undefined,
});

export async function getTrxBalance(address: string): Promise<number> {
  const sun = await tronWeb.trx.getBalance(address);
  return sun / 1_000_000;
}
