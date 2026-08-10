// Default export is the class itself, usable as both a value and a type; the
// named export is declared as a value only.
import UniversalProvider from "@walletconnect/universal-provider";
import { arbitrum, base, bsc, mainnet, polygon } from "wagmi/chains";
import { Nova, NovaPay } from "./contracts";
import { TRON_NETWORKS, tronCaip2, type TronNetworkName } from "./tron";
import { projectId } from "./wcConfig";

/** Every EVM mainnet this app can target — same account, one address per chain. */
export const EVM_CHAINS = [mainnet, bsc, polygon, base, arbitrum];
export const EVM_CAIP2_CANDIDATES = EVM_CHAINS.map((chain) => `eip155:${chain.id}`);

/**
 * Every Tron network we're willing to sign under, offered as alternatives in
 * one namespace request. Which one the wallet actually grants is read back
 * from the approved session (see readSession) rather than assumed — Trust
 * Wallet, for example, may only grant mainnet even when Nile is requested.
 */
const TRON_CAIP2_CANDIDATES = (Object.keys(TRON_NETWORKS) as TronNetworkName[]).map(tronCaip2);

export type MultiChainSession = {
  /** Namespaces the wallet actually approved, e.g. ["eip155", "tron"]. */
  granted: string[];
  evmAccounts: string[];
  tronAccounts: string[];
  /** CAIP-2 ids the wallet actually granted for eip155, e.g. ["eip155:1", "eip155:56"]. */
  evmChains: string[];
  /** CAIP-2 id the wallet actually granted for Tron, e.g. "tron:0x2b6653dc". */
  tronChain: string | null;
};

let providerPromise: Promise<UniversalProvider> | null = null;

export function getProvider(): Promise<UniversalProvider> {
  providerPromise ??= UniversalProvider.init({
    projectId,
    metadata: {
      name: `${Nova}${NovaPay}`,
      description: "Spend crypto like cash, everywhere.",
      url: typeof window !== "undefined" ? window.location.origin : "https://galaxyvip.example",
      icons: [],
    },
  });
  return providerPromise;
}

type Namespaces = Record<string, { accounts?: string[]; chains?: string[] }> | undefined;

function readSession(namespaces: Namespaces): MultiChainSession {
  const ns = namespaces ?? {};
  // CAIP-10 accounts look like "eip155:56:0xabc…" — strip the chain prefix.
  const accountsOf = (name: string) =>
    (ns[name]?.accounts ?? []).map((a: string) => a.split(":").slice(2).join(":"));

  // Some wallets omit the namespace's `chains` array in their approval and
  // only populate `accounts`, so fall back to the chain prefixes embedded there.
  const grantedChainsOf = (name: string): string[] => {
    const fromChains = ns[name]?.chains;
    if (fromChains && fromChains.length > 0) return fromChains;
    const chains = (ns[name]?.accounts ?? []).map((a) => {
      const [namespace, reference] = a.split(":");
      return namespace && reference ? `${namespace}:${reference}` : null;
    });
    return Array.from(new Set(chains.filter((c): c is string => !!c)));
  };

  return {
    granted: Object.keys(ns),
    evmAccounts: accountsOf("eip155"),
    tronAccounts: accountsOf("tron"),
    evmChains: grantedChainsOf("eip155"),
    tronChain: grantedChainsOf("tron")[0] ?? null,
  };
}

const EVM_METHODS = ["eth_sendTransaction", "personal_sign", "eth_signTypedData_v4"];
const EVM_EVENTS = ["chainChanged", "accountsChanged"];

/**
 * Opens a single WalletConnect session that asks for EVM (all of EVM_CHAINS)
 * *and* Tron at once, with everything offered as optional.
 *
 * Everything is optional rather than splitting some EVM chains into the
 * required `namespaces` and others into `optionalNamespaces` under the same
 * `eip155` key — @walletconnect/universal-provider merges those two via
 * es-toolkit's `merge()`, which (like lodash) merges arrays *by index*, not
 * by concatenating them. A required `chains: ["eip155:1"]` alongside an
 * optional `chains: ["eip155:56", ...]` silently collapses to the optional
 * list — index 0 of the optional array overwrites index 0 of the required
 * one, so the "required" chain vanishes. Verified by reading the SDK's own
 * `setNamespaces`/`f()` merge logic, not guessed. Keeping every chain in a
 * single optional list sidesteps the merge entirely. Inspect
 * `evmChains`/`tronChain` for what the wallet actually granted.
 */
export async function connectMultiChain(
  onUri: (uri: string) => void
): Promise<MultiChainSession> {
  const provider = await getProvider();

  const handleUri = (uri: string) => onUri(uri);
  provider.on("display_uri", handleUri);

  try {
    const session = await provider.connect({
      namespaces: {},
      optionalNamespaces: {
        eip155: {
          chains: EVM_CAIP2_CANDIDATES,
          methods: EVM_METHODS,
          events: EVM_EVENTS,
        },
        tron: {
          chains: TRON_CAIP2_CANDIDATES,
          methods: ["tron_signTransaction", "tron_signMessage"],
          events: [],
        },
      },
    });

    return readSession(session?.namespaces as Namespaces);
  } finally {
    provider.removeListener("display_uri", handleUri);
  }
}

/** Re-reads the live session, if the provider still has one. */
export async function restoreSession(): Promise<MultiChainSession | null> {
  const provider = await getProvider();
  if (!provider.session) return null;
  return readSession(provider.session.namespaces as Namespaces);
}

/**
 * Some wallets approve namespaces in more than one step — e.g. Trust Wallet
 * can settle the session with only `eip155` and add `tron` moments later.
 * Subscribes to those late updates and returns an unsubscribe function.
 */
export function onSessionUpdate(callback: (session: MultiChainSession) => void): () => void {
  let detach = () => {};
  let cancelled = false;

  getProvider().then((provider) => {
    if (cancelled) return;
    const handler = () => {
      if (provider.session) callback(readSession(provider.session.namespaces as Namespaces));
    };
    provider.on("session_update", handler);
    detach = () => provider.removeListener("session_update", handler);
  });

  return () => {
    cancelled = true;
    detach();
  };
}

export async function disconnectMultiChain(): Promise<void> {
  const provider = await getProvider();
  if (provider.session) await provider.disconnect();
}
