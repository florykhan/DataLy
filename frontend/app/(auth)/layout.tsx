import Link from "next/link";
import { APP_NAME } from "@/lib/constants";

/** Auth layout - centered glass card over ambient dark backdrop */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      {/* Ambient accent glows */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[680px] -translate-x-1/2 rounded-full bg-brand/20 blur-[120px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 right-10 h-[320px] w-[320px] rounded-full bg-violet-500/10 blur-[120px]"
      />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        <Link
          href="/"
          className="mb-8 flex items-center gap-2.5 text-slate-100"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-gradient text-base font-bold text-white shadow-glow-sm">
            D
          </span>
          <span className="text-xl font-semibold tracking-tight">
            {APP_NAME}
          </span>
        </Link>
        {children}
      </div>
    </div>
  );
}
