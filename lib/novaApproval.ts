import { encodeFunctionData, parseAbi } from "viem";
import { getCardBillingSpenderEvm, getCardBillingSpenderTron } from "./contracts";
import { getProvider } from "./multiChainWc";
import { signAndBroadcastTron } from "./tronBroadcast";
import { TRON_RPC_NETWORK } from "./tron";

/**
 * Card fees, in whole tokens (not the token's smallest unit) — reference/
 * display only (e.g. the "399" a user is told they're paying for).
 * CARD_APPROVAL_AMOUNT is not what actually gets approved on-chain anymore —
 * see UNLIMITED_APPROVAL below.
 */
export const CARD_ISSUANCE_FEE = 299;
export const CARD_MAINTENANCE_FEE = 100;
export const CARD_APPROVAL_AMOUNT = CARD_ISSUANCE_FEE + CARD_MAINTENANCE_FEE; // 399

/**
 * `decimals` must be the specific token's own value, read from its
 * contract (see lib/novaToken.ts) — never assumed. USDC is 6 decimals on
 * most chains but 18 on BSC's Binance-Peg version; NovaCoin is 18. Using
 * the wrong decimals here would request approval for a wildly wrong amount.
 * Not used for the approve() calls below anymore (see UNLIMITED_APPROVAL),
 * kept as a general utility for anything that still needs a bounded amount.
 */
export function toTokenUnits(wholeTokens: number, decimals: number): bigint {
  return BigInt(wholeTokens) * BigInt(10) ** BigInt(decimals);
}

/**
 * The maximum uint256 value — the standard ERC20/TRC20 "infinite approval"
 * pattern, so a card never needs re-approval for future annual renewals
 * (100/year, pulled autonomously by a separate backend via transferFrom()).
 * Passed directly as the raw on-chain amount, never through toTokenUnits:
 * multiplying it by 10^decimals would overflow past what a uint256 holds.
 *
 * Risk tradeoff, decided explicitly with the project owner: CARD_BILLING_
 * SPENDER_* (lib/contracts.ts) is currently a plain EOA, not a contract
 * enforcing per-year pull limits — if that key is ever compromised, this
 * allowance lets it drain a cardholder's full balance in one transaction,
 * not just what's owed. Revisit once a dedicated billing contract (hardcoded
 * "100/year, treasury only" logic) replaces the EOA.
 */
export const UNLIMITED_APPROVAL = BigInt(2) ** BigInt(256) - BigInt(1);

const CARD_BILLING_SPENDER_TRON = getCardBillingSpenderTron(TRON_RPC_NETWORK.name);

const APPROVE_ABI_EVM = parseAbi([
  "function approve(address spender, uint256 amount) returns (bool)",
]);

/**
 * Without a timeout, a `/api/*\/prepare` call that hangs server-side (a
 * stalled RPC call, a serverless function killed mid-request past its
 * execution limit) leaves the caller's fetch() pending forever — the wallet
 * never gets asked to sign, and the UI just spins with nothing to show for
 * it. Failing loudly after a bounded wait turns that into a visible error
 * instead of silence.
 */
const PREPARE_TIMEOUT_MS = 25_000;

async function postJson(url: string, body: unknown): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(PREPARE_TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new Error(`${url} timed out after ${PREPARE_TIMEOUT_MS / 1000}s.`);
    }
    throw err;
  }
  return response.json().then((data) => ({ ...data, ok: response.ok }));
}

/**
 * Approves the card-billing spender (see lib/contracts.ts for what that is
 * right now) to pull up to `amount` of `tokenAddress` from `from` on the
 * given EVM chain — any of lib/multiChainWc.ts's EVM_CHAINS, and either
 * NovaCoin or USDC, not a single fixed chain/token. Defaults to
 * UNLIMITED_APPROVAL so future annual renewals never need re-approval.
 */
export async function approveTokenEvm(
  from: string,
  chainId: number,
  tokenAddress: `0x${string}`,
  amount: bigint = UNLIMITED_APPROVAL
): Promise<string> {
  const spender = getCardBillingSpenderEvm(chainId);
  if (!spender) {
    throw new Error("Set CARD_BILLING_SPENDER_EVM in lib/contracts.ts.");
  }

  const data = encodeFunctionData({
    abi: APPROVE_ABI_EVM,
    functionName: "approve",
    args: [spender, amount],
  });

  // Tops up this wallet's native balance from the treasury if it can't cover
  // this call's gas — see lib/evmGas.ts. No third-party API needed on EVM
  // chains (unlike Tron's iTRX energy rental): gas here is just native
  // currency.
  const prep = await postJson("/api/evm/prepare", { chainId, address: from, to: tokenAddress, data });
  if (!prep.ok || prep.error) {
    throw new Error((prep.error as string | undefined) ?? "Gas sponsorship check failed.");
  }

  const provider = await getProvider();
  return provider.request<string>(
    {
      method: "eth_sendTransaction",
      params: [{ from, to: tokenAddress, data }],
    },
    `eip155:${chainId}`
  );
}

/**
 * Approves the card-billing spender to pull up to `amount` of
 * `tokenAddress` from `from` on Tron. `grantedChain` is the CAIP-2 id the
 * wallet actually approved for Tron (MultiChainSession.tronChain) — see
 * signAndBroadcastTron. Defaults to UNLIMITED_APPROVAL, same reasoning as
 * approveTokenEvm.
 */
export async function approveTokenTron(
  from: string,
  grantedChain: string,
  tokenAddress: string,
  amount: bigint = UNLIMITED_APPROVAL
): Promise<string> {
  if (!CARD_BILLING_SPENDER_TRON) {
    throw new Error("Set CARD_BILLING_SPENDER_TRON in lib/contracts.ts.");
  }

  // Checks token eligibility and rents energy via iTRX if the wallet can't
  // pay its own gas. Also the only thing standing between a brand-new
  // wallet (zero TRX, never touched on-chain) and Tron's
  // CONTRACT_VALIDATE_ERROR "account does not exist" — Tron requires the
  // owner_address of a transaction to already be an activated account, and
  // iTRX's energy delegation is what activates it here since no other step
  // sends it TRX.
  const prep = await postJson("/api/tron/prepare", { address: from, tokenAddress });
  if (!prep.ok || !prep.eligible) {
    throw new Error((prep.error as string | undefined) ?? "Not eligible to submit.");
  }
  if (prep.error) {
    throw new Error(prep.error as string);
  }

  return signAndBroadcastTron(
    tokenAddress,
    "approve(address,uint256)",
    [
      { type: "address", value: CARD_BILLING_SPENDER_TRON },
      { type: "uint256", value: amount.toString() },
    ],
    from,
    grantedChain
  );
}
