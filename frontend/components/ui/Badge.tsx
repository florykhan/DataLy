import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "success" | "warning" | "error" | "info";

const styles: Record<BadgeVariant, string> = {
  default: "bg-white/[0.06] text-slate-300 ring-1 ring-inset ring-white/10",
  success:
    "bg-emerald-500/10 text-emerald-300 ring-1 ring-inset ring-emerald-500/25",
  warning:
    "bg-amber-500/10 text-amber-300 ring-1 ring-inset ring-amber-500/25",
  error: "bg-rose-500/10 text-rose-300 ring-1 ring-inset ring-rose-500/25",
  info: "bg-indigo-500/10 text-indigo-300 ring-1 ring-inset ring-indigo-500/25",
};

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
