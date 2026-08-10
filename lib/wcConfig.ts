/**
 * Shared WalletConnect configuration.
 *
 * This deliberately does not build a wagmi config: nothing in the app uses
 * wagmi's React hooks anymore, and creating the config at module scope was what
 * dragged browser-only storage (indexedDB) into the server render.
 */
export const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "";

if (!projectId && typeof window !== "undefined") {
  console.warn(
    "NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID is not set — WalletConnect cannot open a session."
  );
}
