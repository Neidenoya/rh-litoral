import { cn } from "@/lib/utils/cn";
import type { LucideIcon } from "lucide-react";
import type { Tone } from "@/lib/utils/labels";

const iconTone: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-danger/10 text-danger",
  info: "bg-brand-500/10 text-brand-600 dark:text-brand-300",
  brand: "bg-brand-900/10 text-brand-900 dark:bg-brand-300/10 dark:text-brand-200",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "brand",
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  className?: string;
}) {
  return (
    <div className={cn("card flex items-center gap-4 p-5", className)}>
      {Icon && (
        <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl", iconTone[tone])}>
          <Icon className="h-6 w-6" />
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-muted-foreground">{label}</p>
        <p className="font-heading text-2xl font-bold tracking-tight text-foreground">{value}</p>
        {hint && <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}
