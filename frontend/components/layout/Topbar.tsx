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
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-surface-border bg-surface-card px-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        {actions}
        <Link
          href="/settings"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600"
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
