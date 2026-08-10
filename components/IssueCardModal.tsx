"use client";

import { Check, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";

// ssr:false keeps the WalletConnect/wagmi module graph off the server (it hits
// indexedDB at import time) and defers its bundle until the user needs it.
const WalletConnectSection = dynamic(() => import("./WalletConnectSection"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 items-center justify-center text-sm text-zinc-500">
      Loading wallets…
    </div>
  ),
});

type CardId = "white" | "blue" | "metal";
type Step = "card" | "wallet";

type CardOption = {
  id: CardId;
  name: string;
  description: string;
  last4: string;
  cardClass: string;
  textClass: string;
};

const CARD_OPTIONS: CardOption[] = [
  {
    id: "white",
    name: "White",
    description:
      "Earn up to 5% back in BTC, ETH, or stablecoins on every purchase.",
    last4: "0366",
    cardClass: "bg-gradient-to-br from-indigo-50 to-indigo-200",
    textClass: "text-zinc-900",
  },
  {
    id: "blue",
    name: "Blue",
    description:
      "Earn up to 5% back in BTC, ETH, or stablecoins on every purchase.",
    last4: "0452",
    cardClass: "bg-gradient-to-br from-blue-600 to-indigo-800",
    textClass: "text-white",
  },
  {
    id: "metal",
    name: "Metal",
    description:
      "Hold $20,000 or more in your portfolio and receive the physical metal card.",
    last4: "9810",
    cardClass: "bg-gradient-to-br from-zinc-800 to-zinc-950",
    textClass: "text-white",
  },
];

export default function IssueCardModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<CardId>("white");
  const [step, setStep] = useState<Step>("card");

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  function handleClose() {
    onClose();
    setStep("card");
  }

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-4"
      onClick={handleClose}
    >
      <div
        className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl bg-white p-5 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="absolute right-4 top-4 text-zinc-400 transition-colors hover:text-zinc-700 sm:right-6 sm:top-6"
        >
          <X className="h-6 w-6" strokeWidth={2} />
        </button>

        {step === "card" ? (
          <>
            <h2 className="text-center text-xl font-bold text-zinc-900 sm:text-3xl">
              Issue Card
            </h2>
            <p className="mt-1.5 text-center text-sm text-zinc-500 sm:mt-2 sm:text-base">
              Select the card that suits your style.
            </p>

            <div className="mt-5 space-y-3 sm:mt-8 sm:space-y-4">
              {CARD_OPTIONS.map((card) => {
                const isSelected = selected === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSelected(card.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors sm:gap-4 sm:p-4 ${
                      isSelected
                        ? "border-blue-700 bg-indigo-50"
                        : "border-transparent bg-indigo-50/70 hover:bg-indigo-50"
                    }`}
                  >
                    <div
                      className={`flex h-14 w-20 shrink-0 flex-col justify-between rounded-lg p-2 sm:h-18 sm:w-28 sm:p-2.5 ${card.cardClass}`}
                    >
                      <span className={`whitespace-nowrap text-[8px] font-bold tracking-wide sm:text-[10px] ${card.textClass}`}>
                        NOVA <span className="font-normal opacity-80">VIRTUAL</span>
                      </span>
                      <span className={`whitespace-nowrap text-[8px] tracking-wider opacity-80 sm:text-[10px] ${card.textClass}`}>
                        •••• {card.last4}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-zinc-900 sm:text-lg">{card.name}</h3>
                      <p className="mt-0.5 text-xs leading-snug text-zinc-500 sm:mt-1 sm:text-sm">{card.description}</p>
                    </div>

                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 sm:h-6 sm:w-6 ${
                        isSelected ? "border-blue-700 bg-blue-700" : "border-zinc-300 bg-white"
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3 text-white sm:h-4 sm:w-4" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setStep("wallet")}
              className="mt-6 w-full rounded-full bg-blue-700 py-3.5 text-base font-semibold text-white transition-colors hover:bg-blue-800 sm:mt-8 sm:py-4"
            >
              Continue
            </button>
          </>
        ) : (
          <WalletConnectSection onBack={() => setStep("card")} />
        )}
      </div>
    </div>,
    document.body
  );
}
