import Link from "next/link";
import { APP_NAME } from "@/lib/constants";

/** Auth layout — separate from dashboard shell (login, signup, forgot password) */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-sidebar via-[#143640] to-slate-900 px-4">
      <Link href="/" className="mb-8 flex items-center gap-2 text-white">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand font-bold">
          D
        </span>
        <span className="text-xl font-semibold">{APP_NAME}</span>
      </Link>
      {children}
    </div>
  );
}
