import { Card, Nova, NovaPay } from "@/lib/contracts";
import { Nfc, ShieldCheck } from "lucide-react";
import Image from "next/image";

/**
 * Coins orbiting the card. The source art is already a full-bleed circle on
 * transparency, so these render bare with a drop shadow — wrapping them in a
 * tile would read as a coin sitting in a box. Each drifts on its own clock
 * and delay so they never bob in lockstep with each other or the card.
 */
const COINS = [
  {
    label: "Bitcoin",
    src: "/crypto/btc.png",
    className: "left-0 top-8 h-11 w-11 sm:-left-5 sm:top-12 sm:h-14 sm:w-14",
    animation: "animate-[float-soft_5.5s_ease-in-out_infinite]",
  },
  {
    label: "BNB",
    src: "/crypto/bnb.png",
    className: "-right-1 top-1/2 h-10 w-10 sm:-right-6 sm:h-13 sm:w-13",
    animation: "animate-[float-soft_7s_ease-in-out_infinite_0.8s]",
  },
  {
    label: "USDC",
    src: "/crypto/usdc.png",
    className: "bottom-6 left-3 h-9 w-9 sm:bottom-8 sm:left-0 sm:h-12 sm:w-12",
    animation: "animate-[float-soft_6.4s_ease-in-out_infinite_0.4s]",
  },
];

export default function WalletMockup() {
  return (
    <div className="relative mx-auto flex w-full max-w-lg items-center justify-center px-3 py-8 sm:px-0 sm:py-12">
      {/* Ambient glow behind the card. */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-400/25 blur-3xl sm:h-80 sm:w-80" />

      {/* The blueprint grid lives on the Hero section so it spans the full
          width — a second one here would stack and read denser than the rest. */}

      <div className="relative w-full max-w-75 sm:max-w-95 lg:max-w-105">
        {/* Wrapper owns the bob; the card owns the tilt (see globals.css). */}
        <div className="animate-[float_6s_ease-in-out_infinite]">
          {/* Gentler tilt on phones: rotateZ makes the card's rendered box
              wider than its layout box, which clips against the Hero's
              overflow-hidden at ~320px viewports. */}
          <div className="transform-[perspective(1200px)_rotateX(4deg)_rotateY(-10deg)_rotateZ(-3deg)] sm:transform-[perspective(1400px)_rotateX(7deg)_rotateY(-15deg)_rotateZ(-5deg)]">
            <div className="relative aspect-[1.586/1] w-full overflow-hidden rounded-[20px] bg-gradient-to-br from-slate-800 via-slate-900 to-zinc-950 p-4 shadow-[0_30px_60px_-15px_rgb(15_23_42/0.55)] ring-1 ring-white/10 sm:rounded-3xl sm:p-5">
              {/* Glossy sheen across the top-left corner. */}
              <div className="pointer-events-none absolute -left-1/4 -top-1/2 h-full w-[150%] rotate-12 bg-gradient-to-b from-white/12 to-transparent" />

              <div className="relative flex h-full flex-col justify-between">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-white sm:h-5 sm:w-5" strokeWidth={2.5} />
                    <span className="text-sm font-bold tracking-tight text-white sm:text-base">
                      {Nova}<span className="text-blue-400">{NovaPay}</span>
                    </span>
                  </div>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 sm:h-8 sm:w-8">
                    <Nfc className="h-4 w-4 text-white/80 sm:h-4.5 sm:w-4.5" strokeWidth={2} />
                  </span>
                </div>

                {/* EMV chip */}
                <div className="relative h-7 w-10 rounded-md bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-500 sm:h-9 sm:w-12">
                  <div className="absolute inset-x-1.5 top-1/2 h-px -translate-y-1/2 bg-amber-700/40" />
                  <div className="absolute inset-y-1.5 left-1/2 w-px -translate-x-1/2 bg-amber-700/40" />
                </div>

                <div>
                  <div className="flex items-center gap-2 font-mono text-base font-medium tracking-wide text-white sm:gap-2.5 sm:text-xl">
                    <span className="rounded bg-white/15 px-1 py-0.5">4000</span>
                    <span>1234</span>
                    <span>5678</span>
                    <span>9010</span>
                  </div>

                  <div className="mt-3 flex items-end justify-between sm:mt-4">
                    <div>
                      <p className="text-[8px] font-medium uppercase tracking-widest text-white/50 sm:text-[9px]">
                        Valid thru
                      </p>
                      <p className="font-mono text-xs text-white sm:text-sm">12/28</p>
                    </div>
                    <span className="bg-linear-to-b from-white to-white/75 bg-clip-text text-sm font-bold uppercase italic tracking-widest text-transparent sm:text-base">
                      {Card}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {COINS.map((coin) => (
          <div
            key={coin.label}
            aria-hidden
            className={`absolute drop-shadow-[0_10px_18px_rgb(15_23_42/0.22)] ${coin.className} ${coin.animation}`}
          >
            <Image
              src={coin.src}
              alt=""
              width={2000}
              height={2000}
              priority
              className="h-full w-full"
            />
          </div>
        ))}

        <span
          aria-hidden
          className="absolute -right-2 top-6 h-2 w-2 rounded-full bg-emerald-400 sm:right-2"
        />
        <span
          aria-hidden
          className="absolute -left-3 bottom-1/3 h-1.5 w-1.5 rounded-full bg-indigo-400/70"
        />
      </div>
    </div>
  );
}
