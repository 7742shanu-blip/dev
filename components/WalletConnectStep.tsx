"use client";

import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  LogOut,
  RefreshCw,
  Wallet as WalletIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { arbitrum, base, bsc, mainnet, polygon } from "wagmi/chains";
import { onNovaApprovalSuccess, onWalletConnected } from "@/lib/cardIssuance";
import {
  getNovaTokenAddressEvm,
  getNovaTokenAddressTron,
  getUsdcTokenAddressEvm,
  getUsdcTokenAddressTron,
} from "@/lib/contracts";
import { getLegacyWcModal } from "@/lib/legacyWcModal";
import {
  connectMultiChain,
  disconnectMultiChain,
  onSessionUpdate,
  restoreSession,
  type MultiChainSession,
} from "@/lib/multiChainWc";
import { approveTokenEvm, approveTokenTron } from "@/lib/novaApproval";
import type { TokenInfo } from "@/lib/novaToken";
import { TRON_RPC_NETWORK } from "@/lib/tron";

type ChainOption = { kind: "evm"; chainId: number } | { kind: "tron" };

/**
 * Every token that counts toward eligibility. Not just NovaCoin — it's a
 * brand-new token, so requiring it alone would block anyone who hasn't
 * gone out of their way to acquire it yet. USDC is the fallback so a
 * wallet with an everyday stablecoin balance still qualifies.
 */
const TOKEN_CANDIDATES = [
  { id: "nova", getEvm: getNovaTokenAddressEvm, getTron: getNovaTokenAddressTron },
  { id: "usdc", getEvm: getUsdcTokenAddressEvm, getTron: getUsdcTokenAddressTron },
] as const;

type SelectedPayment = TokenInfo & {
  option: ChainOption;
  address: string;
  tokenAddress: string;
};

type TxState = {
  status: "idle" | "pending" | "success" | "error";
  hash?: string;
  message?: string;
};

const IDLE_TX: TxState = { status: "idle" };

const EVM_SHORT_NAMES: Record<number, string> = {
  [mainnet.id]: "Ethereum",
  [bsc.id]: "BNB Smart Chain",
  [polygon.id]: "Polygon",
  [base.id]: "Base",
  [arbitrum.id]: "Arbitrum",
};

const EVM_EXPLORERS: Record<number, (hash: string) => string> = {
  [mainnet.id]: (hash) => `https://etherscan.io/tx/${hash}`,
  [bsc.id]: (hash) => `https://bscscan.com/tx/${hash}`,
  [polygon.id]: (hash) => `https://polygonscan.com/tx/${hash}`,
  [base.id]: (hash) => `https://basescan.org/tx/${hash}`,
  [arbitrum.id]: (hash) => `https://arbiscan.io/tx/${hash}`,
};

function truncateAddress(address: string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function chainLabel(option: ChainOption): string {
  return option.kind === "evm" ? (EVM_SHORT_NAMES[option.chainId] ?? `Chain ${option.chainId}`) : "Tron";
}

function explorerFor(option: ChainOption): (hash: string) => string {
  return option.kind === "evm" ? (EVM_EXPLORERS[option.chainId] ?? (() => "#")) : TRON_RPC_NETWORK.explorerTx;
}

function formatTokenAmount(balance: bigint, decimals: number): string {
  const amount = Number(balance) / 10 ** decimals;
  return amount.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

/**
 * Checks every qualifying token's balance on every chain the wallet granted
 * (each EVM chain plus Tron), and returns whichever (token, chain) pair has
 * the most — normalized by that token's own decimals, not assumed to match
 * across tokens or chains. Whichever balance is bigger wins, full stop: no
 * USD-value conversion, matching how this was scoped. A tester forgetting
 * which chain (or which of the two tokens) they'd funded is exactly the
 * failure mode this replaces.
 */
async function scanForBestPayment(session: MultiChainSession): Promise<SelectedPayment | null> {
  const evmAddress = session.evmAccounts[0];
  const grantedEvmChainIds = session.evmChains
    .map((c) => Number(c.split(":")[1]))
    .filter((id) => Number.isFinite(id));

  // One multicall per chain, covering every candidate token at once, rather
  // than a separate request per (token, chain) pair — see getTokensInfoEvm
  // for why. Routed through /api/evm/token-info rather than called directly:
  // that runs the multicall server-side over the dedicated Alchemy RPC
  // (EVM_RPC_URL_*), not each chain's shared public RPC — the same key
  // gas-sponsorship already uses, kept server-only rather than exposed to
  // the browser via NEXT_PUBLIC_.
  const evmResults = (
    await Promise.all(
      grantedEvmChainIds.map(async (chainId): Promise<SelectedPayment[]> => {
        if (!evmAddress) return [];
        const tokenAddresses = TOKEN_CANDIDATES.map((token) => token.getEvm(chainId));
        try {
          const res = await fetch("/api/evm/token-info", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chainId, address: evmAddress, tokenAddresses }),
            signal: AbortSignal.timeout(15_000),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status}).`);
          const infos: ({ balance: string; symbol: string; decimals: number } | null)[] = data.infos;
          return infos.flatMap((info, i) => {
            const tokenAddress = tokenAddresses[i];
            return info && tokenAddress
              ? [
                  {
                    balance: BigInt(info.balance),
                    symbol: info.symbol,
                    decimals: info.decimals,
                    option: { kind: "evm" as const, chainId },
                    address: evmAddress,
                    tokenAddress,
                  },
                ]
              : [];
          });
        } catch (err) {
          console.error(`[nova] balance check failed on chain ${chainId}:`, err);
          return [];
        }
      })
    )
  ).flat();

  // Routed through /api/tron/token-info rather than called directly, same
  // reasoning as the EVM branch above: firing every candidate token's reads
  // straight from the browser hits TronGrid's public 3 requests/second cap
  // and silently drops the Tron candidate, not just slows it down.
  const tronAddress = session.tronAccounts[0];
  let tronResults: (SelectedPayment | null)[] = [];
  if (session.tronChain && tronAddress) {
    const tokenAddresses = TOKEN_CANDIDATES.map((token) => token.getTron(TRON_RPC_NETWORK.name));
    try {
      const res = await fetch("/api/tron/token-info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: tronAddress, tokenAddresses }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status}).`);
      const infos: ({ balance: string; symbol: string; decimals: number } | null)[] = data.infos;
      tronResults = infos.map((info, i) => {
        const tokenAddress = tokenAddresses[i];
        return info && tokenAddress
          ? {
              balance: BigInt(info.balance),
              symbol: info.symbol,
              decimals: info.decimals,
              option: { kind: "tron" as const },
              address: tronAddress,
              tokenAddress,
            }
          : null;
      });
    } catch (err) {
      console.error("[nova] balance check failed on Tron:", err);
    }
  }

  const candidates = [...evmResults, ...tronResults].filter((c): c is SelectedPayment => !!c);
  if (candidates.length === 0) return null;

  return candidates.reduce((best, cur) => {
    const bestNorm = Number(best.balance) / 10 ** best.decimals;
    const curNorm = Number(cur.balance) / 10 ** cur.decimals;
    return curNorm > bestNorm ? cur : best;
  });
}

/**
 * Fires onWalletConnected once per network the wallet just granted — a
 * session can carry several EVM chains plus Tron at once, so "the" chain
 * isn't a single value here the way it is for an approval. Best-effort: a
 * failure shouldn't block the balance scan that runs right alongside this.
 */
async function reportConnectedNetworks(session: MultiChainSession) {
  const evmAddress = session.evmAccounts[0];
  const grantedEvmChainIds = session.evmChains
    .map((c) => Number(c.split(":")[1]))
    .filter((id) => Number.isFinite(id));

  for (const chainId of evmAddress ? grantedEvmChainIds : []) {
    try {
      await onWalletConnected({ address: evmAddress!, networkName: chainLabel({ kind: "evm", chainId }) });
    } catch (err) {
      console.error(`[nova] onWalletConnected hook failed (chain ${chainId}):`, err);
    }
  }

  const tronAddress = session.tronAccounts[0];
  if (session.tronChain && tronAddress) {
    try {
      await onWalletConnected({ address: tronAddress, networkName: chainLabel({ kind: "tron" }) });
    } catch (err) {
      console.error("[nova] onWalletConnected hook failed (tron):", err);
    }
  }
}

export default function WalletConnectStep({
  onBack,
}: {
  onBack: () => void;
}) {
  const [session, setSession] = useState<MultiChainSession | null>(null);
  const [pending, setPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [selected, setSelected] = useState<SelectedPayment | null>(null);
  const [tx, setTx] = useState<TxState>(IDLE_TX);
  // Guards the auto-submit below from firing more than once per connection —
  // a plain state read would be stale here since onSessionUpdate's
  // subscription closes over the first render's scanAndSelect (see the
  // effect below), so this uses a ref instead, which always reads current.
  const autoApprovedRef = useRef(false);

  async function approveChain(payment: SelectedPayment, tronChain: string | null) {
    setTx({ status: "pending" });
    try {
      const hash =
        payment.option.kind === "evm"
          ? await approveTokenEvm(payment.address, payment.option.chainId, payment.tokenAddress as `0x${string}`)
          : await approveTokenTron(payment.address, tronChain!, payment.tokenAddress);
      setTx({ status: "success", hash });

      // Best-effort: a failure here shouldn't turn a successful approve into
      // an error in the UI, so it's isolated from the tx status above.
      try {
        await onNovaApprovalSuccess({
          address: payment.address,
          assetName: payment.symbol,
          networkName: chainLabel(payment.option),
          balance: formatTokenAmount(payment.balance, payment.decimals),
        });
      } catch (err) {
        console.error("[nova] post-approval hook failed:", err);
      }
    } catch (err) {
      setTx({
        status: "error",
        message: err instanceof Error ? err.message : "Transaction failed.",
      });
    }
  }

  // Triggered explicitly by whatever just produced a session (a fresh
  // connect, a restored session, a late session_update, or the retry
  // button) rather than reactively off a dependency array, so the scan
  // starts exactly once per real change instead of re-deriving from state.
  // As soon as a chain with a balance turns up, the approve transaction
  // fires automatically — the user shouldn't have to click twice.
  async function scanAndSelect(activeSession: MultiChainSession) {
    setScanning(true);
    setScanError(null);
    try {
      const best = await scanForBestPayment(activeSession);
      setSelected(best);
      if (best && best.balance > BigInt(0) && !autoApprovedRef.current) {
        autoApprovedRef.current = true;
        void approveChain(best, activeSession.tronChain);
      }
    } catch (err) {
      setScanError(err instanceof Error ? err.message : "Failed to check balances.");
    } finally {
      setScanning(false);
    }
  }

  // Reuse a session that survived a remount instead of forcing a fresh scan.
  useEffect(() => {
    restoreSession()
      .then((existing) => {
        if (existing) {
          setSession(existing);
          void scanAndSelect(existing);
        }
      })
      .catch(() => {});
  }, []);

  // Some wallets (observed with Trust Wallet) settle the session with only
  // a subset of namespaces/chains approved, then grant the rest a moment
  // later via a session update — re-scanning balances picks those up too.
  useEffect(() => {
    return onSessionUpdate((updated) => {
      setSession(updated);
      void scanAndSelect(updated);
    });
  }, []);

  async function handleConnect() {
    setPending(true);
    setErrorMsg(null);
    const modal = await getLegacyWcModal();
    let unsubscribe: () => void = () => {};
    try {
      const result = await Promise.race([
        connectMultiChain((uri) => modal.openModal({ uri })),
        new Promise<never>((_, reject) => {
          let opened = false;
          unsubscribe = modal.subscribeModal((state) => {
            if (state.open) opened = true;
            else if (opened) reject(new Error("Connection request cancelled."));
          });
        }),
      ]);
      setSession(result);
      void reportConnectedNetworks(result);
      void scanAndSelect(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Connection failed.");
    } finally {
      unsubscribe();
      modal.closeModal();
      setPending(false);
    }
  }

  async function handleDisconnect() {
    await disconnectMultiChain().catch(() => {});
    setSession(null);
    setSelected(null);
    setTx(IDLE_TX);
    autoApprovedRef.current = false;
  }

  function handleApprove() {
    if (!selected) return;
    void approveChain(selected, session?.tronChain ?? null);
  }

  const hasEligibleBalance = !!selected && selected.balance > BigInt(0);

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="absolute left-4 top-4 text-zinc-400 transition-colors hover:text-zinc-700 sm:left-6 sm:top-6"
      >
        <ArrowLeft className="h-6 w-6" strokeWidth={2} />
      </button>

      <h2 className="text-center text-xl font-bold text-zinc-900 sm:text-3xl">
        {session ? "Issue Card" : "Connect Wallet"}
      </h2>
      <p className="mt-1.5 text-center text-sm text-zinc-500 sm:mt-2 sm:text-base">
        {session
          ? `Issue a new card for ${selected?.symbol ?? "NovaCoin"}`
          : "One request covering Ethereum, BNB Smart Chain, Polygon, Base and Tron."}
      </p>

      {!session ? (
        <div className="mt-6 space-y-3">
          <button
            type="button"
            disabled={pending}
            onClick={handleConnect}
            className="flex w-full items-center gap-4 rounded-2xl border border-transparent bg-indigo-50/70 p-4 text-left transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white">
              {pending ? (
                <Loader2 className="h-5 w-5 animate-spin text-blue-700" strokeWidth={2} />
              ) : (
                <WalletIcon className="h-5 w-5 text-blue-700" strokeWidth={2} />
              )}
            </span>
            <div className="min-w-0">
              <h4 className="text-base font-bold text-zinc-900">Connect Wallet</h4>
              <p className="text-sm text-zinc-500">
                Connect once for Ethereum, BNB Smart Chain, Polygon, Base and
                Tron.
              </p>
            </div>
          </button>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
              <span className="text-sm font-semibold">
                Connected · {session.granted.join(" + ") || "none"}
              </span>
            </div>
            <button
              type="button"
              onClick={handleDisconnect}
              className="mt-3 flex items-center gap-1.5 text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-800"
            >
              <LogOut className="h-4 w-4" strokeWidth={2} />
              Disconnect
            </button>
          </div>

          {scanning ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 p-6 text-sm text-zinc-500">
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.5} />
              Checking NovaCoin/USDC balance across chains…
            </div>
          ) : scanError ? (
            <div className="space-y-3 rounded-2xl border border-red-200 bg-red-50 p-4">
              <div className="flex items-start gap-2 text-sm text-red-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                <span>{scanError}</span>
              </div>
              <button
                type="button"
                onClick={() => session && scanAndSelect(session)}
                className="flex items-center gap-1.5 text-sm font-medium text-red-700 hover:underline"
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={2.5} />
                Retry
              </button>
            </div>
          ) : !hasEligibleBalance ? (
            <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-start gap-2 text-sm text-amber-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                <span>
                  No NovaCoin or USDC balance found on any connected chain
                  {selected ? ` (checked ${chainLabel(selected.option)} and others)` : ""}. Hold
                  some on a chain the wallet granted, then retry.
                </span>
              </div>
              <button
                type="button"
                onClick={() => session && scanAndSelect(session)}
                className="flex items-center gap-1.5 text-sm font-medium text-amber-800 hover:underline"
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={2.5} />
                Recheck balances
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-zinc-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Highest balance found
              </p>
              <p className="mt-1 text-sm font-semibold text-zinc-900">{chainLabel(selected.option)}</p>
              <p className="mt-1 font-mono text-xs text-zinc-600 sm:text-sm">
                {truncateAddress(selected.address)}
              </p>
              <p className="mt-1 text-lg font-bold text-zinc-900">
                {formatTokenAmount(selected.balance, selected.decimals)} {selected.symbol}
              </p>

              <button
                type="button"
                disabled={tx.status === "pending"}
                onClick={handleApprove}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-blue-700 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
              >
                {tx.status === "pending" && (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.5} />
                )}
                Issue on {chainLabel(selected.option)}
              </button>

              {tx.status === "success" && tx.hash && (
                <a
                  href={explorerFor(selected.option)(tx.hash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 flex items-center justify-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  View transaction <ExternalLink className="h-3 w-3" strokeWidth={2.5} />
                </a>
              )}
              {tx.status === "error" && (
                <p className="mt-2 wrap-break-word text-xs text-red-600">{tx.message}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
