import { CircleDollarSign, Globe, ShieldCheck, Smartphone, Wallet, Zap } from "lucide-react";
import type { ComponentType } from "react";

type Feature = {
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  description: string;
};

const FEATURES: Feature[] = [
  {
    icon: Wallet,
    title: "Direct Wallet Integration",
    description:
      "Connect your wallet directly. Spend from your crypto balance with seamless integration.",
  },
  {
    icon: Globe,
    title: "Global Acceptance",
    description:
      "Accepted at 80+ million merchants worldwide. Use it anywhere Visa and Mastercard are accepted.",
  },
  {
    icon: Smartphone,
    title: "Apple Pay & Google Pay",
    description:
      "Add to your digital wallet for contactless payments. Tap to pay with your phone or watch.",
  },
  {
    icon: ShieldCheck,
    title: "Bank-Grade Security",
    description:
      "256-bit encryption, biometric authentication, and real-time fraud monitoring protect every transaction.",
  },
  {
    icon: Zap,
    title: "Instant Approvals",
    description:
      "Get approved in seconds, not days. Just connect your wallet to get started.",
  },
  {
    icon: CircleDollarSign,
    title: "Crypto Rewards",
    description:
      "Earn up to 5% back in BTC, ETH, or stablecoins on every purchase. Stack sats while you spend.",
  },
];

export default function FeatureGrid() {
  return (
    <section className="bg-zinc-50 pb-14 sm:pb-20 lg:pb-28">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-6 px-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8 lg:px-10">
        {FEATURES.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="rounded-2xl border border-zinc-100 bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 sm:h-14 sm:w-14">
              <Icon className="h-6 w-6 text-blue-700 sm:h-7 sm:w-7" strokeWidth={2} />
            </div>
            <h3 className="mt-5 text-lg font-bold text-zinc-900 sm:mt-6 sm:text-2xl">
              {title}
            </h3>
            <p className="mt-2 text-base leading-relaxed text-zinc-500 sm:mt-3 sm:text-lg">
              {description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
