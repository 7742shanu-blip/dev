"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * Display-only language picker: it changes the label, not the page copy.
 * There is no i18n layer behind this yet, so it deliberately does not claim
 * to translate anything — wire it to a real locale switch when one exists.
 *
 * Languages are listed by their own endonym (Español, not "Spanish"), which
 * is what a user scanning for their language actually looks for.
 */
const LANGUAGES = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "it", label: "Italiano", flag: "🇮🇹" },
  { code: "pt", label: "Português", flag: "🇧🇷" },
  { code: "tr", label: "Türkçe", flag: "🇹🇷" },
  { code: "ru", label: "Русский", flag: "🇷🇺" },
  { code: "ar", label: "العربية", flag: "🇸🇦" },
  { code: "hi", label: "हिन्दी", flag: "🇮🇳" },
  { code: "id", label: "Bahasa Indonesia", flag: "🇮🇩" },
  { code: "vi", label: "Tiếng Việt", flag: "🇻🇳" },
  { code: "zh", label: "中文", flag: "🇨🇳" },
  { code: "ja", label: "日本語", flag: "🇯🇵" },
  { code: "ko", label: "한국어", flag: "🇰🇷" },
];

export default function LanguageSelect({
  fullWidth = false,
  onSelect,
}: {
  /** Mobile menu variant: trigger and panel both span the container. */
  fullWidth?: boolean;
  onSelect?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(LANGUAGES[0]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Dismiss on outside click / Escape. setState only ever happens inside
  // these callbacks, never in the effect body — see the note in
  // WalletConnectStep about react-hooks/set-state-in-effect.
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative ${fullWidth ? "w-full" : ""}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Language: ${selected.label}`}
        className={
          fullWidth
            ? "flex w-full items-center gap-2 rounded-xl border border-zinc-200 px-3 py-3 text-base font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
            : "flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100"
        }
      >
        <span aria-hidden>{selected.flag}</span>
        {selected.label}
        <ChevronDown
          aria-hidden
          className={`h-4 w-4 text-zinc-400 transition-transform ${
            fullWidth ? "ml-auto" : ""
          } ${open ? "rotate-180" : ""}`}
          strokeWidth={2.5}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Select language"
          className={`absolute z-50 mt-2 max-h-72 overflow-y-auto overscroll-contain rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl ${
            fullWidth ? "inset-x-0" : "right-0 w-56"
          }`}
        >
          {LANGUAGES.map((language) => {
            const isSelected = language.code === selected.code;
            return (
              <li key={language.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelected(language);
                    setOpen(false);
                    onSelect?.();
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                    isSelected
                      ? "bg-indigo-50 font-semibold text-blue-700"
                      : "font-medium text-zinc-700 hover:bg-zinc-50"
                  }`}
                >
                  <span aria-hidden className="text-base">
                    {language.flag}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{language.label}</span>
                  {isSelected && (
                    <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
