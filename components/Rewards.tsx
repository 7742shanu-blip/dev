import { Box, Component, Diamond, Sparkles, Triangle } from "lucide-react";

const TIERS = [
  { percent: 3, label: "Dining & Travel" },
  { percent: 2, label: "Online Shopping" },
  { percent: 1, label: "Everything Else" },
];

const MAX_PERCENT = 3;

const NETWORKS = [
  { name: "Tron", back: "3%", icon: Triangle, iconBg: "bg-red-50", iconColor: "text-red-500" },
  { name: "Ethereum", back: "3%", icon: Diamond, iconBg: "bg-indigo-50", iconColor: "text-zinc-800" },
  { name: "BSC", back: "2%", icon: Box, iconBg: "bg-amber-50", iconColor: "text-amber-500" },
  { name: "Polygon", back: "4%", icon: Component, iconBg: "bg-violet-50", iconColor: "text-violet-600" },
];

export default function Rewards() {
  return (
    <section id="rewards" className="border-t border-zinc-200 bg-zinc-50 py-14 sm:py-20 lg:py-28">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-16 px-6 lg:grid-cols-2 lg:gap-12 lg:px-10">
        <div>
          <span className="inline-flex items-center rounded-full border border-zinc-200 px-4 py-2 text-sm font-semibold text-blue-700">
            Rewards
          </span>

          <h2 className="mt-6 text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl lg:text-6xl">
            Earn crypto on every swipe.
          </h2>

          <p className="mt-5 max-w-lg text-lg text-zinc-500 sm:text-xl">
            Turn everyday purchases into portfolio growth. Our rewards
            program automatically converts your cashback into your choice
            of cryptocurrency.
          </p>

          <div className="mt-10 space-y-6">
            {TIERS.map((tier) => (
              <div key={tier.label}>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-blue-700 sm:text-3xl">
                    {tier.percent}%
                  </span>
                  <span className="text-base text-zinc-500 sm:text-lg">
                    {tier.label}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-200">
                  <div
                    className="h-full rounded-full bg-blue-700"
                    style={{ width: `${(tier.percent / MAX_PERCENT) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="grid grid-cols-2 gap-3 sm:gap-6">
            {NETWORKS.map((network) => (
              <div
                key={network.name}
                className="rounded-2xl border border-zinc-100 bg-white p-4 shadow-sm sm:p-7"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${network.iconBg}`}
                >
                  <network.icon className={`h-5 w-5 sm:h-6 sm:w-6 ${network.iconColor}`} strokeWidth={2} />
                </div>
                <h3 className="mt-4 text-base font-bold text-zinc-900 sm:mt-5 sm:text-xl">
                  {network.name}
                </h3>
                <p className="mt-1 text-sm text-zinc-500 sm:text-base">
                  Up to {network.back} back
                </p>
              </div>
            ))}
          </div>

          <div className="pointer-events-none absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-blue-700 text-white shadow-lg ring-4 ring-zinc-50 sm:h-24 sm:w-24">
            <Sparkles className="h-3 w-3 sm:h-4 sm:w-4" strokeWidth={2} />
            <span className="mt-0.5 text-base font-bold leading-none sm:mt-1 sm:text-xl">5%</span>
            <span className="text-[9px] font-semibold tracking-wide sm:text-[10px]">MAX</span>
          </div>
        </div>
      </div>
    </section>
  );
}
