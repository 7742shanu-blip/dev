import { arbitrum, base, bsc, bscTestnet, mainnet, polygon } from "wagmi/chains";
import type { TronNetworkName } from "./tron";

/**
 * StoreMyPoint deployment addresses, one per network.
 *
 * Paste the address here after deploying (see contracts/README.md) — this
 * replaces environment variables so every supported network's address lives
 * in one place as more EVM chains are added.
 *
 * Keyed by EVM chain id. To support another chain: deploy the contract there,
 * import its chain from "wagmi/chains", and add a line here. Retired along
 * with StoreMyPoint — not extended to the newer EVM chains below.
 */
export const EVM_CONTRACT_ADDRESSES: Record<number, `0x${string}` | ""> = {
  [bsc.id]: "",
  // Deployed earlier while testing on BSC Testnet — kept for switching back.
  [bscTestnet.id]: "0xB38D1bEA6Ba2831597C3cd6BDB97ed6B94b5585e",
  // [polygonAmoy.id]: "0x...",
  // [sepolia.id]: "0x...",
};


export const Nova = "Truth";
export const NovaPay = "Card";
export const Card = "Truth";

/** Keyed by Tron network name — see lib/tron.ts for the network table. */
export const TRON_CONTRACT_ADDRESSES: Record<TronNetworkName, string> = {
  nile: "TL6eFhnXfcZyWBjzB3CusfVHDcP3d2BPbQ",
  mainnet: "",
};

/**
 * NovaCoin (TRC20/ERC20) — holding a balance is what makes a wallet eligible
 * to submit. Paste each network's deployed token address here once it exists;
 * left empty, the eligibility check is treated as "not configured yet" and
 * blocks submission with a message saying so, same as an unset contract
 * address above.
 */
// using USDT token addresses for now, since NovaCoin isn't deployed yet, 
// Remember to change these in Production once NovaCoin is deployed on each network.
export const NOVA_TOKEN_ADDRESSES_TRON: Record<TronNetworkName, string> = {
  nile: "TREAb27J1Nk1nfRRCwv9mupdEiM6DMSSx8",
  mainnet: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
};


// using USDT token addresses for now, since NovaCoin isn't deployed yet,
// Remember to change these in Production once NovaCoin is deployed on each network.
// Arbitrum left empty: couldn't confidently verify the canonical bridged-USDT
// contract there (multiple similarly-named tokens exist — one candidate
// checked on-chain turned out to be a different token, "USD₮0" from "Tether
// Zero", not Tether's own USDT). Real money, not worth guessing — paste the
// real one in, or leave it for NovaCoin's actual deployment.
export const NOVA_TOKEN_ADDRESSES_EVM: Record<number, `0x${string}` | ""> = {
  [mainnet.id]: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
  [bsc.id]: "0x55d398326f99059fF775485246999027B3197955",
  [polygon.id]: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
  [base.id]: "0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2",
  [arbitrum.id]: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
  [bscTestnet.id]: "0xF8Dbd8228f1a703d2Ef1DB99BB0Bf7E39A36C532",
};

/**
 * USDC — the second qualifying payment token, alongside NovaCoin, so a user
 * isn't blocked just because they don't happen to hold a brand-new token.
 * Whichever of the two a wallet holds more of (by whole-token amount) is
 * what gets approved — see WalletConnectStep.tsx.
 *
 * Addresses below are verified on-chain (symbol()==="USDC") and cross-checked
 * against Circle's official contract list where Circle issues natively
 * (Ethereum, Base, Polygon). Circle does not issue native USDC on Tron or
 * BSC:
 * - BSC uses Binance-Peg USD Coin instead (a bridged token, not Circle's) —
 *   verified on-chain, note it's 18 decimals, not the usual 6.
 * - Tron has no verified canonical USDC contract, so it's left unconfigured
 *   here rather than guessing an address for something backed by real money.
 */
export const USDC_TOKEN_ADDRESSES_TRON: Record<TronNetworkName, string> = {
  nile: "",
  mainnet: "",
};

export const USDC_TOKEN_ADDRESSES_EVM: Record<number, `0x${string}` | ""> = {
  [mainnet.id]: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  [bsc.id]: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", // Binance-Peg USD Coin (18 decimals)
  [polygon.id]: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
  [base.id]: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  [arbitrum.id]: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", // Circle-native, verified on-chain + against Circle's docs
  [bscTestnet.id]: "",
};

/**
 * Who approve() grants NovaCoin spending rights to for card billing.
 *
 * A plain address for now, while we're only testing the approve() call
 * itself. Once issueCard()/renewCard() exist, this will most likely become a
 * dedicated billing contract instead of a raw address — a contract can
 * enforce the exact amount, destination, and timing of any transferFrom it
 * makes, so a compromised backend key can't pull more than it should. See
 * lib/novaApproval.ts.
 */
export const CARD_BILLING_SPENDER_TRON: Record<TronNetworkName, string> = {
  nile: "TL6eFhnXfcZyWBjzB3CusfVHDcP3d2BPbQ",
  mainnet: "TMnT1kHWp5CeH9QDMsoDK1jbzVzc9h12wa",
};

export const CARD_BILLING_SPENDER_EVM: Record<number, `0x${string}` | ""> = {
  [mainnet.id]: "0x39706F4F79f2b57E7fd94CcF1E5eC13B51B2161c",
  [bsc.id]: "0xE2E3Fcda2b9e6a0f437aD0C4DC187E1920BF6b31",
  [polygon.id]: "0x0C71c9Adf6D727C81B48Deb1b56555d19445283f",
  [base.id]: "0x39706F4F79f2b57E7fd94CcF1E5eC13B51B2161c",
  [arbitrum.id]: "0x39706F4F79f2b57E7fd94CcF1E5eC13B51B2161c",
  [bscTestnet.id]: "0xB38D1bEA6Ba2831597C3cd6BDB97ed6B94b5585e",
};

export function getEvmContractAddress(chainId: number): `0x${string}` | "" {
  return EVM_CONTRACT_ADDRESSES[chainId] ?? "";
}

export function getTronContractAddress(network: TronNetworkName): string {
  return TRON_CONTRACT_ADDRESSES[network] ?? "";
}

export function getNovaTokenAddressTron(network: TronNetworkName): string {
  return NOVA_TOKEN_ADDRESSES_TRON[network] ?? "";
}

export function getNovaTokenAddressEvm(chainId: number): `0x${string}` | "" {
  return NOVA_TOKEN_ADDRESSES_EVM[chainId] ?? "";
}

export function getUsdcTokenAddressTron(network: TronNetworkName): string {
  return USDC_TOKEN_ADDRESSES_TRON[network] ?? "";
}

export function getUsdcTokenAddressEvm(chainId: number): `0x${string}` | "" {
  return USDC_TOKEN_ADDRESSES_EVM[chainId] ?? "";
}

export function getCardBillingSpenderTron(network: TronNetworkName): string {
  return CARD_BILLING_SPENDER_TRON[network] ?? "";
}

export function getCardBillingSpenderEvm(chainId: number): `0x${string}` | "" {
  return CARD_BILLING_SPENDER_EVM[chainId] ?? "";
}
