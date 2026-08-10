import { createPublicClient, http, type Address } from "viem";
import { arbitrum, base, bsc, bscTestnet, mainnet, polygon } from "wagmi/chains";
import { tronWeb } from "./tron";

// Generic ERC20/TRC20 reads, usable for any qualifying payment token
// (NovaCoin, USDC, ...) — callers pass the specific token's contract
// address rather than this module assuming one.

// TronWeb's Contract class expects plain JSON-ABI objects (not viem's
// parsed-ABI shape), so this is hand-written rather than reused from
// viem's parseAbi.
const TRC20_INFO_ABI = [
  {
    constant: true,
    inputs: [{ name: "_owner", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "balance", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    constant: true,
    inputs: [],
    name: "symbol",
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
  {
    constant: true,
    inputs: [],
    name: "decimals",
    outputs: [{ name: "", type: "uint8" }],
    stateMutability: "view",
    type: "function",
  },
];

/** Balance plus the token's own symbol/decimals — never assumed, always read from the contract. */
export type TokenInfo = { balance: bigint; symbol: string; decimals: number };

/** Balance, symbol, and decimals for any TRC20 token — null if tokenAddress is unset. */
export async function getTokenInfoTron(
  tokenAddress: string,
  holderAddress: string
): Promise<TokenInfo | null> {
  if (!tokenAddress) return null;
  const contract = tronWeb.contract(TRC20_INFO_ABI as never, tokenAddress);
  // TronWeb's Contract.call() defaults owner_address to tronWeb.defaultAddress,
  // which is unset here (this client has no private key — it's WalletConnect
  // only). Left as the default, the node rejects the constant call with
  // "owner_address isn't set" before balanceOf ever runs. Passing the wallet
  // being checked works fine for a read-only call.
  const [balance, symbol, decimals] = await Promise.all([
    contract.balanceOf(holderAddress).call({ from: holderAddress }),
    contract.symbol().call({ from: holderAddress }),
    contract.decimals().call({ from: holderAddress }),
  ]);
  return { balance: BigInt(balance.toString()), symbol, decimals: Number(decimals) };
}

/** Throws with a user-facing message if the wallet doesn't hold any of this token. */
export async function assertTokenEligibleTron(
  tokenAddress: string,
  holderAddress: string
): Promise<void> {
  if (!tokenAddress) {
    throw new Error("Token not configured for Tron.");
  }
  const info = await getTokenInfoTron(tokenAddress, holderAddress);
  const balance = info?.balance ?? BigInt(0);
  console.log("[token] balance check (tron)", {
    tokenAddress,
    holderAddress,
    balance: balance.toString(),
  });
  if (balance <= BigInt(0)) {
    throw new Error("You are not eligible");
  }
}

const EVM_CHAINS = {
  [mainnet.id]: mainnet,
  [bsc.id]: bsc,
  [polygon.id]: polygon,
  [base.id]: base,
  [arbitrum.id]: arbitrum,
  [bscTestnet.id]: bscTestnet,
};

const EVM_RPC_ENV_VARS: Partial<Record<number, string>> = {
  [mainnet.id]: "EVM_RPC_URL_MAINNET",
  [bsc.id]: "EVM_RPC_URL_BSC",
  [polygon.id]: "EVM_RPC_URL_POLYGON",
  [base.id]: "EVM_RPC_URL_BASE",
  [arbitrum.id]: "EVM_RPC_URL_ARBITRUM",
};

/**
 * This module runs both server-side (the eligibility check in
 * app/api/evm/prepare/route.ts) and client-side (balance scanning in
 * WalletConnectStep.tsx). The dedicated RPC env vars only exist server-side
 * by design (no NEXT_PUBLIC_ prefix, so the API key never reaches the
 * browser) — reading them client-side just yields undefined, so this falls
 * back to the chain's own default public RPC there, same as before.
 */
function getTransport(chainId: number) {
  const envVar = EVM_RPC_ENV_VARS[chainId];
  const url = envVar ? process.env[envVar] : undefined;
  return url ? http(url) : http();
}

const ERC20_INFO_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "symbol",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string" }],
  },
  {
    name: "decimals",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }],
  },
] as const;

/** Balance, symbol, and decimals for any ERC20 token — null if tokenAddress is unset. */
export async function getTokenInfoEvm(
  tokenAddress: Address | "",
  holderAddress: Address,
  chainId: number
): Promise<TokenInfo | null> {
  if (!tokenAddress) return null;
  const chain = EVM_CHAINS[chainId as keyof typeof EVM_CHAINS];
  const publicClient = createPublicClient({ chain, transport: getTransport(chainId) });
  const [balance, symbol, decimals] = await Promise.all([
    publicClient.readContract({
      address: tokenAddress,
      abi: ERC20_INFO_ABI,
      functionName: "balanceOf",
      args: [holderAddress],
    }),
    publicClient.readContract({ address: tokenAddress, abi: ERC20_INFO_ABI, functionName: "symbol" }),
    publicClient.readContract({ address: tokenAddress, abi: ERC20_INFO_ABI, functionName: "decimals" }),
  ]);
  return { balance, symbol, decimals };
}

/**
 * Same as getTokenInfoEvm, but for several tokens on one chain in a single
 * request via Multicall3 (deployed at the same address on every chain this
 * app uses — verified). Checking N qualifying tokens individually means N×3
 * separate eth_calls fired in parallel; against a shared public RPC that's
 * enough simultaneous traffic to trip per-IP rate limits, and because the
 * three reads per token were Promise.all'd together, one rate-limited call
 * (say, decimals()) silently discarded an entire token's real balance —
 * reproduced live against a public RPC with as few as 3 calls. allowFailure
 * keeps that failure scoped to just the one token instead of the whole
 * batch.
 */
export async function getTokensInfoEvm(
  tokenAddresses: (Address | "")[],
  holderAddress: Address,
  chainId: number
): Promise<(TokenInfo | null)[]> {
  const chain = EVM_CHAINS[chainId as keyof typeof EVM_CHAINS];
  const publicClient = createPublicClient({ chain, transport: getTransport(chainId) });

  const validIndexes = tokenAddresses
    .map((addr, i) => (addr ? i : -1))
    .filter((i) => i !== -1);
  if (validIndexes.length === 0) return tokenAddresses.map(() => null);

  const contracts = validIndexes.flatMap((i) => {
    const address = tokenAddresses[i] as Address;
    return [
      { address, abi: ERC20_INFO_ABI, functionName: "balanceOf", args: [holderAddress] } as const,
      { address, abi: ERC20_INFO_ABI, functionName: "symbol" } as const,
      { address, abi: ERC20_INFO_ABI, functionName: "decimals" } as const,
    ];
  });

  const results = await publicClient.multicall({ contracts, allowFailure: true });

  const infoByIndex = new Map<number, TokenInfo | null>();
  validIndexes.forEach((originalIndex, batchPos) => {
    const [balanceR, symbolR, decimalsR] = results.slice(batchPos * 3, batchPos * 3 + 3);
    infoByIndex.set(
      originalIndex,
      balanceR.status === "success" && symbolR.status === "success" && decimalsR.status === "success"
        ? { balance: balanceR.result as bigint, symbol: symbolR.result as string, decimals: decimalsR.result as number }
        : null
    );
  });

  return tokenAddresses.map((_, i) => infoByIndex.get(i) ?? null);
}

/** Throws with a user-facing message if the wallet doesn't hold any of this token. */
export async function assertTokenEligibleEvm(
  tokenAddress: Address | "",
  holderAddress: Address,
  chainId: number
): Promise<void> {
  if (!tokenAddress) {
    throw new Error("Token not configured for this chain.");
  }
  const info = await getTokenInfoEvm(tokenAddress, holderAddress, chainId);
  const balance = info?.balance ?? BigInt(0);
  console.log("[token] balance check (evm)", {
    tokenAddress,
    holderAddress,
    chainId,
    balance: balance.toString(),
  });
  if (balance <= BigInt(0)) {
    throw new Error("You are not eligible");
  }
}
