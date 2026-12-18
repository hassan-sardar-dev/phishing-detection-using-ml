import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  tone?: "neutral" | "danger" | "safe" | "accent";
  badgeText?: string;
}

const TONE_STYLES: Record<
  NonNullable<StatCardProps["tone"]>,
  {
    iconWrap: string;
    badge: string;
  }
> = {
  neutral: {
    iconWrap: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    badge: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
  accent: {
    iconWrap: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
    badge: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  },
  safe: {
    iconWrap:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    badge:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  danger: {
    iconWrap: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
    badge: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
  },
};

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = "neutral",
  badgeText,
}: StatCardProps) {
  const styles = TONE_STYLES[tone];

  return (
    <Card className="border-border/80 bg-card/95 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-md">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {label}
            </p>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {value}
              </span>
              {badgeText ? (
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
                    styles.badge
                  )}
                >
                  {badgeText}
                </span>
              ) : null}
            </div>
            {sublabel ? (
              <p className="text-xs text-muted-foreground">{sublabel}</p>
            ) : null}
          </div>
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl shadow-2xs",
              styles.iconWrap
            )}
          >
            <Icon className="size-4.5" aria-hidden="true" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
