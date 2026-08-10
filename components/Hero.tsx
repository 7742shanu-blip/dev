"use client";

import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import IssueCardModal from "./IssueCardModal";
import WalletMockup from "./WalletMockup";

const TRUST_POINTS = ["No Credit Check", "Instant Approval", "Zero Annual Fee"];

export default function Hero() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50 via-white to-white">
      {/*
        Faint blueprint grid. Deliberately near-threshold (~4% line opacity) —
        it should register as texture rather than as a visible pattern. The
        mask dissolves it before the section ends so it doesn't cut off in a
        hard line against the white below.
      */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-size-[38px_38px] sm:bg-size-[56px_56px] lg:bg-size-[64px_64px]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgb(15 23 42 / 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgb(15 23 42 / 0.045) 1px, transparent 1px)",
          maskImage: "linear-gradient(to bottom, black 55%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 55%, transparent 100%)",
        }}
      />

      <div className="relative mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-10 px-5 py-14 sm:gap-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:px-10 lg:py-28">
        <div>
          <span className="inline-flex items-center rounded-full bg-white px-4 py-2 text-xs font-semibold text-blue-700 shadow-sm ring-1 ring-zinc-200 sm:text-sm">
            Now Available Worldwide
          </span>

          <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight text-zinc-900 sm:mt-6 sm:text-5xl lg:text-6xl">
            Spend Crypto
            <br />
            Like Cash.
            <br />
            <span className="text-blue-700">Everywhere.</span>
          </h1>

          <p className="mt-4 max-w-md text-base leading-relaxed text-zinc-500 sm:mt-6 sm:text-lg">
            The first card that connects directly to your crypto wallet.
            Spend straight from your wallet balance — no transfers, no
            top-ups, no waiting.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="w-full rounded-full bg-blue-700 px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-blue-700/20 transition-colors hover:bg-blue-800 sm:w-auto"
            >
              Issue Card
            </button>
            <button
              type="button"
              className="w-full rounded-full border border-zinc-200 bg-white px-7 py-3.5 text-base font-semibold text-zinc-900 transition-colors hover:bg-zinc-50 sm:w-auto"
            >
              Learn More
            </button>
          </div>

          <dl className="mt-8 flex flex-wrap gap-x-6 gap-y-3 sm:mt-10 sm:gap-x-8">
            {TRUST_POINTS.map((point) => (
              <div key={point} className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" strokeWidth={2} />
                <span className="text-sm font-medium text-zinc-600">{point}</span>
              </div>
            ))}
          </dl>
        </div>

        <WalletMockup />
      </div>

      <IssueCardModal open={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </section>
  );
}
