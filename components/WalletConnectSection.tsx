"use client";

import WalletConnectStep from "./WalletConnectStep";

// Loaded only once the user reaches the wallet step, and never on the server:
// the WalletConnect module graph touches indexedDB at import time, which throws
// during SSR and takes down the module factory of whatever imported it.
//
// No wagmi/TronLink React providers are needed here — the flow talks to
// WalletConnect's UniversalProvider directly.
export default function WalletConnectSection({ onBack }: { onBack: () => void }) {
  return <WalletConnectStep onBack={onBack} />;
}
