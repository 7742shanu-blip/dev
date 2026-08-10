import { createPublicClient, createWalletClient, http, type Address, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { arbitrum, base, bsc, bscTestnet, mainnet, polygon } from "wagmi/chains";

// Server-only: reads process.env.EVM_TREASURY_PRIVATE_KEY and
// EVM_RPC_URL_*. Never import this from client-facing code — only
// app/api/evm/**/route.ts should import it.

const CHAINS = {
  [mainnet.id]: mainnet,
  [bsc.id]: bsc,
  [polygon.id]: polygon,
  [base.id]: base,
  [arbitrum.id]: arbitrum,
  [bscTestnet.id]: bscTestnet,
};

/**
 * wagmi/chains' default RPCs (e.g. BSC's bsc-dataseed.binance.org) throttle
 * or silently stall requests from cloud/datacenter IPs — fine from a phone
 * or a local dev machine, but that's exactly what a Vercel serverless
 * function is, and it's what caused this route to hang past a 25s
 * client-side timeout in production while working fine locally.
 *
 * publicnode.com was tried next, but its free BSC tier rejects
 * eth_getTransactionReceipt ("Archive requests require a personal token") —
 * exactly the call waitForTransactionReceipt below needs after sponsoring,
 * so that broke the flow a different way. These are dedicated Alchemy
 * endpoints instead — verified live (all four chains) to handle every
 * method this file uses, including that one and the zero-balance
 * eth_estimateGas call below.
 */
const EVM_RPC_ENV_VARS: Partial<Record<number, string>> = {
  [mainnet.id]: "EVM_RPC_URL_MAINNET",
  [bsc.id]: "EVM_RPC_URL_BSC",
  [polygon.id]: "EVM_RPC_URL_POLYGON",
  [base.id]: "EVM_RPC_URL_BASE",
  [arbitrum.id]: "EVM_RPC_URL_ARBITRUM",
};

function getRpcUrl(chainId: number): string {
  const envVar = EVM_RPC_ENV_VARS[chainId];
  const url = envVar && process.env[envVar];
  if (!url) throw new Error(`Set ${envVar ?? `EVM_RPC_URL_* for chain ${chainId}`} in .env.local.`);
  return url;
}

/** Sponsor only if the wallet can't cover the call's cost plus this margin. */
const SPONSOR_BUFFER_PERCENT = BigInt(120);

/**
 * Per-chain floor under the computed sponsorship, in wei — never sponsor
 * less than this even if gasLimit*gasPrice*buffer comes out lower.
 *
 * Arbitrum needed one: a real approve() there failed with insufficient gas
 * despite the computed buffered estimate looking reasonable (~0.0000014
 * ETH). Checked Arbitrum's own NodeInterface.gasEstimateComponents
 * precompile to see whether L1 calldata-posting cost (an L2-specific cost
 * eth_estimateGas/eth_gasPrice can under-account for) explained it — it
 * didn't; L1 was only ~0.6% of the gas there, not the dominant factor. The
 * real-world figure below (confirmed working) is ~4.5x the computed
 * estimate, most likely because Arbitrum's L2 base fee is materially more
 * volatile than the other chains here and had moved by the time the
 * transaction was actually submitted. Rather than chase the exact cause
 * further, this floors Arbitrum's sponsorship at the confirmed-working
 * amount; the dynamic estimate still wins if it's ever higher.
 */
const SPONSOR_MIN_WEI: Partial<Record<number, bigint>> = {
  [arbitrum.id]: BigInt("51517311582000"), // 0.000051517311582 ETH
  [base.id]: BigInt("51517311582000"), // 0.000051517311582 ETH
  [mainnet.id]: BigInt("515173115820"), // 0.000051517311582 ETH
  [bsc.id]: BigInt("5151731158200"), // 0.0000051517311582 BNB
  [polygon.id]: BigInt("91517311582000000"), // 0.091517311582 MATIC
  [bscTestnet.id]: BigInt("5151731158200"), // 0.0000051517311582 BNB
};

function getChain(chainId: number) {
  const chain = CHAINS[chainId as keyof typeof CHAINS];
  if (!chain) throw new Error(`No EVM chain configured for chain id ${chainId}.`);
  return chain;
}

/**
 * A short timeout plus a single retry keeps the worst case bounded — viem's
 * own defaults (10s timeout, 3 retries with backoff) can silently compound
 * to well over a minute against a slow/rate-limited endpoint, which is
 * indistinguishable from "hanging" to whatever's waiting on this route.
 */
function getTransport(chainId: number) {
  return http(getRpcUrl(chainId), { timeout: 8_000, retryCount: 1 });
}

function getTreasuryAccount() {
  const key = process.env.EVM_TREASURY_PRIVATE_KEY;
  if (!key) throw new Error("Set EVM_TREASURY_PRIVATE_KEY in .env.local.");
  return privateKeyToAccount(key as Hex);
}

export type EvmSponsorResult =
  | { sponsored: false }
  | { sponsored: true; hash: Hex; amountWei: string };

/**
 * Tops up `address`'s native-token balance on `chainId` if it can't cover
 * calling `to` with `data`, using a treasury wallet funded via
 * EVM_TREASURY_PRIVATE_KEY. Sends only the shortfall (required cost + 20%
 * buffer, minus whatever the wallet already has), not the full buffered
 * amount, so the treasury isn't over-spending on wallets with some balance.
 *
 * Gas is estimated for `address` itself (not the treasury) so the number
 * reflects what this exact wallet will actually pay — verified live against
 * BSC that `eth_estimateGas` succeeds for a zero-balance sender as long as
 * gasPrice isn't included in that call (the node only enforces the
 * balance-covers-cost check when a gasPrice is present); viem's
 * `estimateGas` omits it unless explicitly passed, so this works even for a
 * completely unfunded wallet.
 */
export async function sponsorEvmGasIfNeeded(params: {
  chainId: number;
  address: Address;
  to: Address;
  data: Hex;
}): Promise<EvmSponsorResult> {
  const { chainId, address, to, data } = params;
  const chain = getChain(chainId);
  const publicClient = createPublicClient({ chain, transport: getTransport(chainId) });

  const [balance, gasLimit, gasPrice] = await Promise.all([
    publicClient.getBalance({ address }),
    publicClient.estimateGas({ account: address, to, data }),
    publicClient.getGasPrice(),
  ]);

  const requiredWei = gasLimit * gasPrice;
  const computedWei = (requiredWei * SPONSOR_BUFFER_PERCENT) / BigInt(100);
  const minWei = SPONSOR_MIN_WEI[chainId] ?? BigInt(0);
  const bufferedWei = computedWei > minWei ? computedWei : minWei;

  console.log("[evm-gas] status", {
    chainId,
    address,
    balance: balance.toString(),
    gasLimit: gasLimit.toString(),
    gasPrice: gasPrice.toString(),
    computedWei: computedWei.toString(),
    minWei: minWei.toString(),
    bufferedWei: bufferedWei.toString(),
  });

  if (balance >= bufferedWei) {
    console.log("[evm-gas] wallet can already cover this call, skipping sponsorship");
    return { sponsored: false };
  }

  const shortfall = bufferedWei - balance;
  const account = getTreasuryAccount();
  const walletClient = createWalletClient({ account, chain, transport: getTransport(chainId) });

  console.log("[evm-gas] sponsoring", { chainId, address, shortfall: shortfall.toString() });
  const hash = await walletClient.sendTransaction({ to: address, value: shortfall });
  await publicClient.waitForTransactionReceipt({ hash });
  console.log("[evm-gas] funded", hash);

  return { sponsored: true, hash, amountWei: shortfall.toString() };
}
