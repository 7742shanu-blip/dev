"use client";

import { Nova, NovaPay } from "@/lib/contracts";
import { useState } from "react";
import IssueCardModal from "./IssueCardModal";

const TRUST_PILLS = ["No Hidden Fees", "Cancel Anytime", "24/7 Support"];

export default function CTA() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <section className="border-t border-zinc-200 bg-zinc-50 py-14 sm:py-20 lg:py-28">
      <div className="mx-auto max-w-4xl px-5 sm:px-6 lg:px-10">
        <div className="rounded-3xl border border-zinc-200 bg-white/60 px-5 py-12 text-center sm:px-12 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-5xl lg:text-6xl">
            Ready to transform how you spend crypto?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-zinc-500 sm:mt-6 sm:text-xl">
            Join 500,000+ users who trust {Nova}
            {NovaPay} for their everyday crypto spending.
          </p>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="mt-8 w-full rounded-full bg-blue-700 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-blue-700/20 transition-colors hover:bg-blue-800 sm:mt-10 sm:w-auto sm:text-lg"
          >
            Issue Card — It&apos;s Free
          </button>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:mt-8 sm:gap-3">
            {TRUST_PILLS.map((pill) => (
              <span
                key={pill}
                className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-600 sm:px-5 sm:text-base"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>
      </div>

      <IssueCardModal open={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </section>
  );
}
