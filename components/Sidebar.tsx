"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  History,
  LayoutDashboard,
  Menu,
  RefreshCw,
  SearchCode,
  Shield,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { checkApiHealth } from "@/services/api";
import type { HealthStatus } from "@/types";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Overview",
    description: "Threat posture & recent scans",
    icon: LayoutDashboard,
  },
  {
    href: "/scanner",
    label: "URL Scanner",
    description: "Single & batch inspection",
    icon: SearchCode,
  },
  {
    href: "/history",
    label: "Scan History",
    description: "Audit log & CSV export",
    icon: History,
  },
  {
    href: "/performance",
    label: "Performance",
    description: "RF vs LR model metrics",
    icon: BarChart3,
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checking, setChecking] = useState(false);

  const refreshHealth = useCallback(async () => {
    setChecking(true);
    try {
      const status = await checkApiHealth();
      setHealth(status);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    checkApiHealth().then((status) => {
      if (active) setHealth(status);
    });
    const timer = window.setInterval(() => {
      checkApiHealth().then((status) => {
        if (active) setHealth(status);
      });
    }, 20_000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-2 px-2">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5"
          >
            <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <Shield className="size-4.5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-foreground">
                PhishTrap ML
              </p>
              <p className="text-[11px] text-muted-foreground">
                URL Threat Intelligence
              </p>
            </div>
          </Link>
          <ThemeToggle />
        </div>

        <nav aria-label="Primary navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200",
                  isActive
                    ? "bg-blue-50/90 font-semibold text-blue-700 shadow-2xs ring-1 ring-blue-200/70 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800/50"
                    : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0 transition-transform duration-200 group-hover:scale-105",
                    isActive
                      ? "text-blue-600 dark:text-blue-400"
                      : "text-muted-foreground group-hover:text-foreground"
                  )}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate leading-none">{item.label}</p>
                  <p className="mt-1 truncate text-[11px] font-normal text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Engine Status Footer */}
      <div className="rounded-xl border border-border/80 bg-background/70 p-3.5 text-xs shadow-2xs backdrop-blur-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <Activity className="size-3.5 text-blue-600 dark:text-blue-400" />
            Inference Engine
          </span>
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                health?.online
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  health?.online ? "animate-pulse bg-emerald-600" : "bg-amber-600"
                )}
              />
              {health?.online ? "API Live" : "Local Mode"}
            </span>
            <button
              type="button"
              onClick={() => void refreshHealth()}
              disabled={checking}
              aria-label="Refresh API status"
              title="Re-check backend connection"
              className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
            >
              <RefreshCw className={cn("size-3", checking && "animate-spin")} />
            </button>
          </div>
        </div>
        <p className="mt-1.5 leading-relaxed text-[11px] text-muted-foreground">
          {health?.online
            ? `Connected to ${health.endpoint}${
                health.datasetSamples
                  ? ` • ${health.datasetSamples.toLocaleString()} training URLs`
                  : ""
              }`
            : "Backend offline — using local 16-feature lexical scorer."}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
            <Shield className="size-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-bold tracking-tight">PhishTrap ML</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted"
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 h-full w-72 border-r border-border bg-background p-4">
            {navContent}
          </aside>
        </div>
      ) : null}

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border/80 bg-card/60 p-4 lg:sticky lg:top-0 lg:block lg:h-screen">
        {navContent}
      </aside>
    </>
  );
}
