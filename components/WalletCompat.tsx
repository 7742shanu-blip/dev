import Image from "next/image";
import { SUPPORTED_WALLETS } from "@/lib/wallets";

export default function WalletCompat() {
  // Duplicated so the marquee can loop seamlessly at -50%.
  const items = [...SUPPORTED_WALLETS, ...SUPPORTED_WALLETS];

  return (
    <div className="border-t border-zinc-200 bg-white py-10 sm:py-14">
      <p className="mb-6 px-5 text-center text-sm font-medium text-zinc-500 sm:mb-8">
        Works with your favorite wallets
      </p>

      <div className="group relative overflow-hidden">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-linear-to-r from-white to-transparent sm:w-16" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-linear-to-l from-white to-transparent sm:w-16" />

        <div className="flex w-max animate-[marquee_45s_linear_infinite] items-center gap-6 group-hover:[animation-play-state:paused] sm:gap-10">
          {items.map((wallet, i) => (
            <div
              key={`${wallet.name}-${i}`}
              className="flex shrink-0 items-center gap-2 opacity-60 grayscale transition hover:opacity-100 hover:grayscale-0 sm:gap-2.5"
            >
              <Image
                src={wallet.logo}
                alt={wallet.name}
                width={120}
                height={120}
                className="h-7 w-7 shrink-0 rounded-lg object-contain sm:h-9 sm:w-9"
              />
              <span className="whitespace-nowrap text-sm font-semibold text-zinc-700 sm:text-base">
                {wallet.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
