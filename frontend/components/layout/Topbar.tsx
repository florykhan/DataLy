import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { LogoutBtn } from "../auth/LogoutBtn";

interface TopbarProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function Topbar({ title, subtitle, actions }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.07] bg-app/70 pl-16 pr-4 backdrop-blur-xl md:px-6">
      <div className="min-w-0">
        <h1 className="truncate text-base font-semibold tracking-tight text-slate-100">
          {title}
        </h1>
        {subtitle && (
          <p className="truncate text-xs text-slate-400">{subtitle}</p>
        )}
      </div>
      <div className="flex items-center gap-2.5 sm:gap-3">
        {actions}
        <Link
          href="/settings"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-gradient text-xs font-semibold text-white ring-1 ring-white/10 transition-transform hover:scale-105 focus-ring"
          title="Account"
        >
          AA
        </Link>

        <LogoutBtn />
      </div>
    </header>
  );
}

export function TopbarUploadAction() {
  return (
    <Link href="/datasets/upload">
      <Button size="sm">Upload dataset</Button>
    </Link>
  );
}
