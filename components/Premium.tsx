"use client";

import { Plane, Sparkles, Star, Users } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import IssueCardModal from "./IssueCardModal";
import { Nova, NovaPay } from "@/lib/contracts";

const PERKS = [
  { icon: Star, label: "Premium Metal Design" },
  { icon: Plane, label: "Airport Lounge Access" },
  { icon: Users, label: "Priority Support 24/7" },
  { icon: Sparkles, label: "2x Rewards Multiplier" },
];

export default function Premium() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <section id="premium" className="border-t border-zinc-200 bg-zinc-50 py-14 sm:py-20 lg:py-28">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-zinc-100 bg-white p-6 shadow-sm sm:gap-12 sm:p-12 lg:grid-cols-2 lg:gap-16 lg:p-14">
          <div>
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-blue-700">
              Exclusive
            </span>

            <h2 className="mt-6 text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl lg:text-6xl">
              Metal Card. Zero Cost.
            </h2>

            <p className="mt-5 max-w-lg text-lg text-zinc-500 sm:text-xl">
              Maintain a balance of $20,000 or more in your connected
              wallet. Unlock Priority Pass, dedicated concierge, double
              cashback, and more. Annual fee: none.
            </p>

            <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
              {PERKS.map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50">
                    <Icon className="h-5 w-5 text-blue-700" strokeWidth={2} />
                  </span>
                  <span className="text-base font-medium text-zinc-800 sm:text-lg">
                    {label}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="mt-10 rounded-full bg-blue-700 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-blue-700/20 transition-colors hover:bg-blue-800 sm:text-lg"
            >
              Check Eligibility
            </button>
          </div>

          <div className="relative w-full">
            <Image
              src="/wallet.png"
              alt={`${Nova}${NovaPay} app showing balance, assets, and quick actions`}
              width={1920}
              height={1723}
              className="h-auto w-full"
            />
          </div>
        </div>
      </div>

      <IssueCardModal open={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </section>
  );
}
