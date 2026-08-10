import { Lock, ScanFace, ShieldCheck, ShieldHalf, TimerReset } from "lucide-react";
import { Nova, NovaPay } from "@/lib/contracts";

const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "Rewards", href: "#rewards" },
      { label: "Premium Card", href: "#premium" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "#" },
      { label: "Terms of Service", href: "#" },
      { label: "Cookie Policy", href: "#" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help Center", href: "#" },
      { label: "Contact Us", href: "#" },
      { label: "Status Page", href: "#" },
    ],
  },
];

const OFFICES = [
  { flag: "🇨🇦", country: "Canada", city: "Toronto" },
  { flag: "🇳🇱", country: "Netherlands", city: "Amsterdam" },
  { flag: "🇬🇧", country: "United Kingdom", city: "London" },
  { flag: "🇭🇰", country: "Hong Kong", city: "Hong Kong SAR" },
];

const SECURITY_BADGES = [
  { icon: Lock, label: "256-bit Encryption" },
  { icon: ShieldHalf, label: "Fraud Monitoring" },
  { icon: ScanFace, label: "Biometric Auth" },
  { icon: TimerReset, label: "Regular Security Reviews" },
];

export default function Footer() {
  return (
    <footer className="bg-white">
      <div className="border-t border-zinc-200">
        <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-10 px-5 py-12 sm:grid-cols-2 sm:gap-12 sm:px-6 sm:py-16 lg:grid-cols-4 lg:px-10">
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-blue-700" strokeWidth={2.25} />
              <span className="text-lg font-bold tracking-tight text-zinc-900">
                Nova<span className="text-blue-700">Pay</span>
              </span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-zinc-500">
              The future of crypto payments. Spend your digital assets
              anywhere with a card that connects directly to your wallet.
            </p>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-semibold text-zinc-900">{column.title}</h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-sm text-zinc-500 transition-colors hover:text-zinc-900"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-zinc-200 bg-zinc-50">
        <div className="mx-auto max-w-[1320px] px-5 py-10 sm:px-6 sm:py-14 lg:px-10">
          <div className="flex items-center gap-2 text-zinc-900">
            <ShieldCheck className="h-5 w-5 text-blue-700" strokeWidth={2} />
            <h3 className="text-lg font-bold">Global Presence</h3>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {OFFICES.map((office) => (
              <div
                key={office.country}
                className="rounded-2xl border border-zinc-200 bg-white p-6"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xl" aria-hidden>
                    {office.flag}
                  </span>
                  <span className="text-lg font-bold text-zinc-900">
                    {office.country}
                  </span>
                </div>
                <span className="mt-3 inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  Regional Office
                </span>
                <p className="mt-3 text-sm text-zinc-500">{office.city}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-200">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-center gap-3 px-5 py-6 sm:gap-4 sm:px-6 sm:py-8 lg:px-10">
          {SECURITY_BADGES.map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="flex items-center gap-2 rounded-full border border-zinc-200 px-4 py-2 text-sm text-zinc-600"
            >
              <Icon className="h-4 w-4 text-blue-700" strokeWidth={2} />
              {label}
            </span>
          ))}
        </div>
      </div>

      <div className="border-t border-zinc-200">
        <div className="mx-auto max-w-4xl px-5 py-8 text-center sm:px-6 sm:py-10 lg:px-10">
          <p className="text-sm font-medium text-zinc-700">
            © 2026 {Nova}{NovaPay}. All rights reserved.
          </p>
          <p className="mx-auto mt-4 max-w-3xl text-xs leading-relaxed text-zinc-400">
            Card services are subject to our Terms of Service, Privacy
            Policy, and applicable fee schedule. Cryptocurrency-to-fiat
            conversions are executed at prevailing market rates through our
            liquidity partners. Digital asset holdings are not insured by
            the FDIC, SIPC, or equivalent deposit protection schemes. The
            value of cryptocurrencies may fluctuate significantly, and past
            performance is not indicative of future results.
          </p>
        </div>
      </div>
    </footer>
  );
}
