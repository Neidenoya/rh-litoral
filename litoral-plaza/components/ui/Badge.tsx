import { cn } from "@/lib/utils/cn";
import type { Tone } from "@/lib/utils/labels";

const toneClasses: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-danger/10 text-danger",
  info: "bg-brand-500/10 text-brand-600 dark:text-brand-300",
  brand: "bg-brand-900/10 text-brand-900 dark:bg-brand-300/10 dark:text-brand-200",
};

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return <span className={cn("badge", toneClasses[tone], className)}>{children}</span>;
}
