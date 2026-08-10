/**
 * The wallets this app actually supports — one list, used both by the
 * "works with your favorite wallets" strip on the landing page and by the
 * WalletConnect modal's allowlist (lib/legacyWcModal.ts).
 *
 * Sharing the list is the point: advertising a wallet the connect modal
 * won't actually offer is a compatibility claim the app can't honour, and
 * keeping two hand-maintained lists in sync is how that happens. Adding a
 * wallet here adds it to both places at once.
 *
 * `id` values are WalletConnect explorer wallet ids, each resolved from
 * https://explorer-api.walletconnect.com/v3/wallets by exact name match —
 * never hand-copied, since a wrong id silently offers the wrong wallet.
 * `logo` files were fetched from that same explorer and self-hosted under
 * public/wallets/.
 */
export type SupportedWallet = {
  name: string;
  /** WalletConnect explorer wallet id. */
  id: string;
  logo: string;
};

export const SUPPORTED_WALLETS: SupportedWallet[] = [
  {
    name: "Trust Wallet",
    id: "4622a2b2d6af1c9844944291e5e7351a6aa24cd7b23099efac1b2fd875da31a0",
    logo: "/wallets/trust.png",
  },
  {
    name: "MetaMask",
    id: "c57ca95b47569778a828d19178114f4db188b89b763c899ba0be274e97267d96",
    logo: "/wallets/metamask.png",
  },
  {
    name: "Coinbase Wallet",
    id: "d0ca99ff52b99abc48743dad0f7fc891e041be73574f7fac4afe5d4bb83845c8",
    logo: "/wallets/coinbase.png",
  },
  {
    name: "Binance Wallet",
    id: "8a0ee50d1f22f6651afcae7eb4253e52a3310b90af5daef78a8c4929a9bb99d4",
    logo: "/wallets/binance.png",
  },
  {
    name: "OKX Wallet",
    id: "971e689d0a5be527bac79629b4ee9b925e82208e5168b733496a09c0faed0709",
    logo: "/wallets/okx.png",
  },
  {
    name: "Uniswap Wallet",
    id: "c03dfee351b6fcc421b4494ea33b9d4b92a984f87aa76d1663bb28705e95034a",
    logo: "/wallets/uniswap.png",
  },
  {
    name: "Bybit Wallet",
    id: "15c8b91ade1a4e58f3ce4e7a0dd7f42b47db0c8df7e0d84f63eb39bcb96c4e0f",
    logo: "/wallets/bybit.png",
  },
  {
    name: "SafePal",
    id: "0b415a746fb9ee99cce155c2ceca0c6f6061b1dbca2d722b3ba16381d0562150",
    logo: "/wallets/safepal.png",
  },
  {
    name: "Exodus",
    id: "e9ff15be73584489ca4a66f64d32c4537711797e30b6660dbcb71ea72a42b1f4",
    logo: "/wallets/exodus.png",
  },
  {
    name: "Phantom",
    id: "a797aa35c0fadbfc1a53e7f675162ed5226968b44a19ee3d24385c64d1d3c393",
    logo: "/wallets/phantom.png",
  },
  {
    name: "Klever Wallet",
    id: "fbea6f68df4e6ce163c144df86da89f24cb244f19b53903e26aea9ab7de6393c",
    // Explorer served this one as JPEG data; extension matches the bytes.
    logo: "/wallets/klever.jpg",
  },
  {
    name: "TokenPocket",
    id: "20459438007b75f4f4acb98bf29aa3b800550309646d375da5fd4aac6c2a2c66",
    logo: "/wallets/tokenpocket.png",
  },
  {
    name: "Rainbow",
    id: "1ae92b26df02f0abca6304df07debccd18262fdf5fe82daa81593582dac9a369",
    logo: "/wallets/rainbow.png",
  },
  {
    name: "Zerion",
    id: "ecc4036f814562b41a5268adc86270fba1365471402006302e70169465b7ac18",
    logo: "/wallets/zerion.png",
  },
  {
    name: "Ledger Wallet",
    id: "19177a98252e07ddfc9af2083ba8e07ef627cb6103467ffebb3f8f4205fd7927",
    logo: "/wallets/ledger.png",
  },
  {
    name: "Fireblocks",
    id: "5864e2ced7c293ed18ac35e0db085c09ed567d67346ccb6f58a0327a75137489",
    logo: "/wallets/fireblocks.png",
  },
];

export const SUPPORTED_WALLET_IDS = SUPPORTED_WALLETS.map((w) => w.id);
