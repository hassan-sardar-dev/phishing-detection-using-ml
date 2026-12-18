"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Loader2,
  Radar,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { ResultCard } from "@/components/ResultCard";
import { StatCard } from "@/components/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  getModelPerformance,
  getScanHistory,
  getScanHistoryServerSnapshot,
  scanUrl,
  subscribeScanHistory,
} from "@/services/api";
import type { ModelPerformancePayload, ScanResult } from "@/types";
import { cn } from "@/lib/utils";

const QUICK_EXAMPLES = [
  "https://www.google.com",
  "http://paypal-secure-login-verify-account.com/login",
  "http://192.168.45.12/auth/confirm-session?token=88219",
];

export function Dashboard() {
  const [urlInput, setUrlInput] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const history = useSyncExternalStore(
    subscribeScanHistory,
    getScanHistory,
    getScanHistoryServerSnapshot
  );
  const [selectedResult, setSelectedResult] = useState<ScanResult | null>(null);
  const [perf, setPerf] = useState<ModelPerformancePayload | null>(null);

  const activeResult = selectedResult ?? history[0] ?? null;

  useEffect(() => {
    let active = true;
    getModelPerformance().then((data) => {
      if (active) setPerf(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = history.length;
    const phishingCount = history.filter((h) => h.label === "Phishing").length;
    const legitimateCount = total - phishingCount;
    const avgRisk =
      total > 0
        ? Math.round(
            (history.reduce((acc, item) => acc + item.probability, 0) / total) *
              1000
          ) / 10
        : 0;
    const primaryModel = perf?.models.find((m) => m.isPrimary) ?? perf?.models[0];

    return {
      total,
      phishingCount,
      legitimateCount,
      avgRisk,
      rocAuc: primaryModel ? `${(primaryModel.rocAuc * 100).toFixed(1)}%` : "99.1%",
    };
  }, [history, perf]);

  async function handleQuickScan(targetUrl?: string) {
    const candidate = (targetUrl ?? urlInput).trim();
    if (!candidate) {
      setError("Paste or type a URL to run a threat check.");
      return;
    }

    setError(null);
    setIsScanning(true);
    try {
      const result = await scanUrl(candidate);
      setSelectedResult(result);
      if (!targetUrl) {
        setUrlInput("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to analyze URL.");
    } finally {
      setIsScanning(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Thesis Hero: Immediate URL Threat Check */}
      <section className="relative overflow-hidden rounded-2xl border border-border/80 bg-card/95 p-6 shadow-xs">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-blue-500/10 blur-3xl dark:bg-blue-500/15"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/90 px-3 py-1 text-xs font-medium text-blue-700 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Random Forest • 16-Feature Lexical Analysis
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Inspect suspicious URLs before users click
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Analyze domain structure, character entropy, IP masking, and redirect
              patterns in real time using the PhishTrap ML pipeline.
            </p>
          </div>

          <Link
            href="/scanner"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-background/80 px-3.5 py-2 text-xs font-semibold text-blue-600 transition-colors hover:bg-muted dark:text-blue-400"
          >
            Open batch scanner <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleQuickScan();
          }}
          className="relative mt-5 flex flex-col gap-2.5 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Enter URL to scan (e.g. http://paypal-secure-login-verify-account.com/login)"
              aria-label="URL to scan"
              className="h-11 bg-background pr-9 pl-10 font-mono text-sm shadow-2xs"
            />
            {urlInput ? (
              <button
                type="button"
                onClick={() => setUrlInput("")}
                aria-label="Clear URL input"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
          <Button
            type="submit"
            disabled={isScanning}
            className="h-11 bg-gradient-to-r from-blue-600 to-indigo-600 px-6 text-white shadow-xs transition-all duration-200 hover:from-blue-700 hover:to-indigo-700"
          >
            {isScanning ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              "Scan URL"
            )}
          </Button>
        </form>

        {error ? (
          <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        ) : null}

        <div className="relative mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Try sample:</span>
          {QUICK_EXAMPLES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setUrlInput(sample);
                void handleQuickScan(sample);
              }}
              className="max-w-xs truncate rounded-lg border border-border bg-muted/50 px-2.5 py-1 font-mono text-[11px] text-foreground transition-all duration-150 hover:border-blue-300 hover:bg-muted dark:hover:border-blue-800"
            >
              {sample}
            </button>
          ))}
        </div>
      </section>

      {/* Telemetry KPI Grid */}
      <section aria-label="Scan summary metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Scans"
          value={stats.total}
          sublabel={`${stats.legitimateCount} verified legitimate`}
          icon={Radar}
          tone="accent"
        />
        <StatCard
          label="Phishing Caught"
          value={stats.phishingCount}
          sublabel={
            stats.total > 0
              ? `${Math.round((stats.phishingCount / stats.total) * 100)}% threat rate`
              : "No scans yet"
          }
          icon={ShieldAlert}
          tone="danger"
        />
        <StatCard
          label="Avg Risk Score"
          value={`${stats.avgRisk.toFixed(1)}%`}
          sublabel="Mean probability across history"
          icon={ShieldCheck}
          tone={stats.avgRisk >= 50 ? "danger" : "safe"}
        />
        <StatCard
          label="Model ROC-AUC"
          value={stats.rocAuc}
          sublabel="Random Forest classifier"
          badgeText="Primary"
          icon={BarChart3}
          tone="safe"
        />
      </section>

      {/* Active Verdict + Recent Scans Feed */}
      <section className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Latest Inspection Verdict
            </h2>
            {activeResult ? (
              <Link
                href="/scanner"
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Deep-dive in Scanner
              </Link>
            ) : null}
          </div>
          {activeResult ? (
            <ResultCard result={activeResult} defaultExpanded={false} />
          ) : (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Run a scan above to inspect a URL&apos;s lexical signals and 16-feature vector.
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-3 xl:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Recent Activity
            </h2>
            <Link
              href="/history"
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              View all ({history.length})
            </Link>
          </div>
          <Card className="border-border/80 bg-card/95 shadow-xs">
            <CardHeader className="space-y-3 pb-3">
              <div>
                <CardTitle className="text-sm font-medium">
                  Select a scan to inspect
                </CardTitle>
                <CardDescription className="text-xs">
                  Stored locally in browser history alongside live API checks.
                </CardDescription>
              </div>
              {stats.total > 0 ? (
                <div className="space-y-1.5">
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="bg-emerald-500 transition-all duration-300"
                      style={{
                        width: `${(stats.legitimateCount / stats.total) * 100}%`,
                      }}
                    />
                    <div
                      className="bg-rose-500 transition-all duration-300"
                      style={{
                        width: `${(stats.phishingCount / stats.total) * 100}%`,
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>{stats.legitimateCount} legitimate</span>
                    <span>{stats.phishingCount} phishing</span>
                  </div>
                </div>
              ) : null}
            </CardHeader>
            <CardContent className="divide-y divide-border/60 p-0">
              {history.slice(0, 6).map((item) => {
                const isPhishing = item.label === "Phishing";
                const isSelected = activeResult?.id === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedResult(item)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/50",
                      isSelected && "bg-blue-50/60 dark:bg-blue-950/30"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {isPhishing ? (
                        <ShieldAlert className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                      ) : (
                        <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-medium text-foreground">
                          {item.url}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {item.hostname} •{" "}
                          {new Date(item.scannedAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant={isPhishing ? "destructive" : "secondary"}
                      className={cn(
                        "shrink-0 font-mono text-[11px] tabular-nums",
                        !isPhishing &&
                          "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      )}
                    >
                      {(item.probability * 100).toFixed(0)}%
                    </Badge>
                  </button>
                );
              })}

              {history.length === 0 ? (
                <div className="px-5 py-10 text-center text-xs text-muted-foreground">
                  No scans recorded yet.
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
