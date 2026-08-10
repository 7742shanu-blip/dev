import type { WalletConnectModal } from "@walletconnect/modal";
import { SUPPORTED_WALLET_IDS } from "./wallets";
import { projectId } from "./wcConfig";

// The pre-AppKit WalletConnect modal. It is deprecated upstream, so it is kept
// behind a lazy import: the bundle is only fetched when someone actually picks
// the WalletConnect option, and it never touches the server.
let modalPromise: Promise<WalletConnectModal> | null = null;

export function getLegacyWcModal(): Promise<WalletConnectModal> {
  modalPromise ??= import("@walletconnect/modal").then(
    ({ WalletConnectModal }) =>
      new WalletConnectModal({
        projectId,
        themeMode: "light",
        // 'ALL' excludes the whole explorer listing, so the recommended list
        // below becomes a strict whitelist — including inside "View All".
        explorerExcludedWalletIds: "ALL",
        explorerRecommendedWalletIds: SUPPORTED_WALLET_IDS,
      })
  );
  return modalPromise;
}
