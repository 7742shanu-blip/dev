import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Nova, NovaPay } from "@/lib/contracts";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${Nova}${NovaPay} — Spend Crypto Like Cash, Everywhere`,
  description:
    "The first card that connects directly to your crypto wallet. Spend straight from your wallet balance with no transfers or top-ups.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/* Wallet/utility extensions inject attributes onto <body> before React
          hydrates (e.g. cz-shortcut-listen), which reports as a hydration
          mismatch. Only body's own attributes are exempted here. */}
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-white text-zinc-900"
      >
        {children}
      </body>
    </html>
  );
}
