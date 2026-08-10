"use client";

import { Menu, ShieldCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import IssueCardModal from "./IssueCardModal";
import LanguageSelect from "./LanguageSelect";
import { Nova, NovaPay } from "@/lib/contracts";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Rewards", href: "#rewards" },
  { label: "Premium", href: "#premium" },
  { label: "FAQ", href: "#faq" },
];

export default function Navbar() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isMenuOpen]);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200 bg-zinc-50/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-330 items-center justify-between px-5 sm:h-20 sm:px-6 lg:px-10">
        <a href="#" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-700 sm:h-9 sm:w-9">
            <ShieldCheck className="h-5 w-5 text-white sm:h-5.5 sm:w-5.5" strokeWidth={2.5} />
          </span>
          <span className="text-lg font-bold tracking-tight text-zinc-900 sm:text-xl">
            {Nova}<span className="text-blue-700">{NovaPay}</span>
          </span>
        </a>

        <nav className="hidden items-center gap-10 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-[15px] font-medium text-zinc-600 transition-colors hover:text-zinc-900"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="hidden lg:block">
            <LanguageSelect />
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="rounded-full bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 sm:px-5 sm:py-2.5"
          >
            Get Started
          </button>

          <button
            type="button"
            onClick={() => setIsMenuOpen((v) => !v)}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            className="-mr-1 flex h-10 w-10 items-center justify-center rounded-full text-zinc-700 transition-colors hover:bg-zinc-200/70 md:hidden"
          >
            {isMenuOpen ? (
              <X className="h-6 w-6" strokeWidth={2} />
            ) : (
              <Menu className="h-6 w-6" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <nav className="border-t border-zinc-200 bg-white md:hidden">
          <div className="space-y-1 px-5 py-4">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setIsMenuOpen(false)}
                className="block rounded-xl px-3 py-3 text-base font-medium text-zinc-700 transition-colors hover:bg-indigo-50 hover:text-zinc-900"
              >
                {link.label}
              </a>
            ))}

            <div className="mt-2">
              <LanguageSelect fullWidth onSelect={() => setIsMenuOpen(false)} />
            </div>
          </div>
        </nav>
      )}

      <IssueCardModal open={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </header>
  );
}
