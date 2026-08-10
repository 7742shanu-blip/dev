function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M16.365 1.43c0 1.14-.42 2.06-1.26 2.86-.9.86-2.02 1.36-3.14 1.28-.12-1.1.42-2.24 1.24-2.96.86-.76 2.28-1.28 3.16-1.18zM20.6 17.24c-.44 1.02-.96 1.98-1.6 2.86-.86 1.18-1.56 2-2.6 2.02-1 .02-1.34-.64-2.72-.64-1.38 0-1.76.62-2.7.66-1 .04-1.78-1.06-2.66-2.24-1.78-2.4-3.16-6.78-1.32-9.74.9-1.46 2.52-2.38 4.28-2.4 1.02-.02 1.98.68 2.62.68.64 0 1.82-.84 3.06-.72.52.02 1.98.2 2.92 1.52-.08.04-1.74 1.02-1.72 3.02.02 2.4 2.1 3.2 2.14 3.22-.02.06-.34 1.16-1.18 1.76z" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.07-1.47-.22-2.12H12v3.85h6.6c-.13 1.06-.85 2.66-2.45 3.73l-.02.15 3.56 2.76.25.02c2.27-2.1 3.58-5.19 3.58-8.39z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.79-2.93c-1.01.7-2.37 1.19-4.15 1.19-3.17 0-5.86-2.09-6.82-4.99l-.14.01-3.7 2.87-.05.13C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.18 14.37a7.4 7.4 0 0 1-.4-2.37c0-.82.15-1.62.39-2.37l-.01-.16-3.75-2.9-.12.06A11.96 11.96 0 0 0 0 12c0 1.93.46 3.75 1.29 5.37l3.89-3z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c2.26 0 3.78.97 4.65 1.79l3.39-3.3C17.94 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.63l3.88 3C6.14 6.84 8.83 4.75 12 4.75z"
      />
    </svg>
  );
}

export default function PaymentLogos() {
  return (
    <div className="border-t border-zinc-200 bg-white py-6 sm:py-8">
      <div className="mx-auto flex max-w-[1320px] items-center justify-center gap-4 px-5 sm:gap-6 sm:px-6">
        <div className="flex items-center gap-2 rounded-lg border border-zinc-200 px-4 py-2 text-zinc-800">
          <AppleIcon />
          <span className="text-sm font-semibold">Pay</span>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-zinc-200 px-4 py-2 text-zinc-800">
          <GoogleIcon />
          <span className="text-sm font-semibold">Pay</span>
        </div>
      </div>
    </div>
  );
}
