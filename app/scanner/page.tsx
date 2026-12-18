"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Layers,
  Loader2,
  SearchCode,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { ResultCard } from "@/components/ResultCard";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { scanUrl } from "@/services/api";
import type { ScanResult } from "@/types";
import { cn } from "@/lib/utils";

const SAMPLE_PROFILES = [
  {
    label: "Clean Brand (Google)",
    url: "https://www.google.com",
    expected: "Legitimate",
  },
  {
    label: "Brand Impersonation",
    url: "http://paypal-secure-login-verify-account.com/login",
    expected: "Phishing",
  },
  {
    label: "IP + Redirect Trick",
    url: "http://192.168.10.55/banking/login?next=//verify.tk&user=admin@bank",
    expected: "Phishing",
  },
  {
    label: "Developer Docs",
    url: "https://nextjs.org/docs/app/getting-started",
    expected: "Legitimate",
  },
];

export default function ScannerPage() {
  const [singleUrl, setSingleUrl] = useState(
    "http://paypal-secure-login-verify-account.com/login"
  );
  const [singleResult, setSingleResult] = useState<ScanResult | null>(null);
  const [singleLoading, setSingleLoading] = useState(false);
  const [singleError, setSingleError] = useState<string | null>(null);

  const [batchText, setBatchText] = useState(
    [
      "https://www.google.com",
      "http://paypal-secure-login-verify-account.com/login",
      "https://github.com/vercel/next.js",
      "http://192.168.45.12/auth/confirm-session?token=88219&redirect=//evil.xyz",
    ].join("\n")
  );
  const [batchResults, setBatchResults] = useState<ScanResult[]>([]);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [selectedBatchItem, setSelectedBatchItem] = useState<ScanResult | null>(
    null
  );

  async function handleSingleScan(target?: string) {
    const candidate = (target ?? singleUrl).trim();
    if (!candidate) {
      setSingleError("Please enter a URL to inspect.");
      return;
    }

    setSingleError(null);
    setSingleLoading(true);
    try {
      const result = await scanUrl(candidate);
      setSingleResult(result);
    } catch (err) {
      setSingleError(err instanceof Error ? err.message : "Scan failed.");
    } finally {
      setSingleLoading(false);
    }
  }

  async function handleBatchScan() {
    const lines = batchText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 25);

    if (lines.length === 0) return;

    setBatchLoading(true);
    setBatchProgress({ done: 0, total: lines.length });
    try {
      const results: ScanResult[] = [];
      for (const [idx, line] of lines.entries()) {
        const res = await scanUrl(line);
        results.push(res);
        setBatchProgress({ done: idx + 1, total: lines.length });
      }
      setBatchResults(results);
      setSelectedBatchItem(results[0] ?? null);
    } finally {
      setBatchLoading(false);
      setBatchProgress(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          URL Threat Scanner
        </h1>
        <p className="text-sm text-muted-foreground">
          Inspect a single URL or scan up to 25 URLs in batch across all 16 lexical
          and structural features.
        </p>
      </div>

      <Tabs defaultValue="single" className="space-y-5">
        <TabsList>
          <TabsTrigger value="single" className="gap-1.5">
            <SearchCode className="size-3.5" />
            Single URL
          </TabsTrigger>
          <TabsTrigger value="batch" className="gap-1.5">
            <Layers className="size-3.5" />
            Batch Scan
          </TabsTrigger>
        </TabsList>

        <TabsContent value="single" className="space-y-6">
          <Card className="border-border/80 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base">Deep Lexical Inspection</CardTitle>
              <CardDescription>
                Extracts URL length, Shannon entropy, subdomain depth, TLD trust,
                and obfuscation markers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSingleScan();
                }}
                className="flex flex-col gap-2.5 sm:flex-row"
              >
                <Input
                  type="text"
                  value={singleUrl}
                  onChange={(e) => setSingleUrl(e.target.value)}
                  placeholder="https://example.com/login"
                  aria-label="Target URL"
                  className="h-10 flex-1 font-mono text-sm"
                />
                <Button
                  type="submit"
                  disabled={singleLoading}
                  className="h-10 bg-blue-600 px-5 text-white hover:bg-blue-700"
                >
                  {singleLoading ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Scanning...
                    </>
                  ) : (
                    "Inspect URL"
                  )}
                </Button>
              </form>

              {singleError ? (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {singleError}
                </p>
              ) : null}

              <div className="space-y-2 pt-1">
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Sparkles className="size-3.5" />
                  Quick test profiles
                </p>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_PROFILES.map((sample) => (
                    <button
                      key={sample.url}
                      type="button"
                      onClick={() => {
                        setSingleUrl(sample.url);
                        void handleSingleScan(sample.url);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs transition-colors hover:bg-muted"
                    >
                      <span className="font-medium text-foreground">
                        {sample.label}
                      </span>
                      <Badge
                        variant={
                          sample.expected === "Phishing"
                            ? "destructive"
                            : "secondary"
                        }
                        className={cn(
                          "text-[10px]",
                          sample.expected === "Legitimate" &&
                            "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        )}
                      >
                        {sample.expected}
                      </Badge>
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {singleResult ? (
            <ResultCard result={singleResult} defaultExpanded />
          ) : (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Click <strong className="text-foreground">Inspect URL</strong> or
                choose a test profile above to run a full lexical breakdown.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="batch" className="space-y-6">
          <Card className="border-border/80 shadow-xs">
            <CardHeader>
              <CardTitle className="text-base">Batch URL Queue</CardTitle>
              <CardDescription>
                Paste one URL per line (max 25 URLs per batch). Results are saved to
                scan history automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <textarea
                value={batchText}
                onChange={(e) => setBatchText(e.target.value)}
                rows={5}
                aria-label="Batch URLs"
                placeholder="https://example.com&#10;http://suspicious-login-verify.xyz"
                className="w-full rounded-lg border border-input bg-background p-3 font-mono text-xs leading-relaxed text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  {
                    batchText
                      .split(/\r?\n/)
                      .map((l) => l.trim())
                      .filter(Boolean).length
                  }{" "}
                  URLs queued
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={batchLoading || !batchText}
                    onClick={() => {
                      setBatchText("");
                      setBatchResults([]);
                      setSelectedBatchItem(null);
                    }}
                  >
                    Clear
                  </Button>
                  <Button
                    type="button"
                    disabled={batchLoading}
                    onClick={() => void handleBatchScan()}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700"
                  >
                    {batchLoading ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        {batchProgress
                          ? `Scanning ${batchProgress.done}/${batchProgress.total}...`
                          : "Scanning batch..."}
                      </>
                    ) : (
                      "Run Batch Scan"
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {batchResults.length > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-border/80 bg-card/95 px-4 py-3 shadow-2xs">
                  <p className="text-[11px] font-medium text-muted-foreground uppercase">
                    Scanned
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
                    {batchResults.length}
                  </p>
                </div>
                <div className="rounded-xl border border-rose-200/80 bg-rose-50/60 px-4 py-3 dark:border-rose-900/60 dark:bg-rose-950/25">
                  <p className="text-[11px] font-medium text-rose-700 uppercase dark:text-rose-300">
                    Phishing
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-rose-700 tabular-nums dark:text-rose-300">
                    {batchResults.filter((r) => r.label === "Phishing").length}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 dark:border-emerald-900/60 dark:bg-emerald-950/25">
                  <p className="text-[11px] font-medium text-emerald-700 uppercase dark:text-emerald-300">
                    Legitimate
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                    {batchResults.filter((r) => r.label === "Legitimate").length}
                  </p>
                </div>
                <div className="rounded-xl border border-border/80 bg-card/95 px-4 py-3 shadow-2xs">
                  <p className="text-[11px] font-medium text-muted-foreground uppercase">
                    Mean Risk
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
                    {(
                      (batchResults.reduce((acc, r) => acc + r.probability, 0) /
                        batchResults.length) *
                      100
                    ).toFixed(1)}
                    %
                  </p>
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-12">
              <Card className="border-border/80 shadow-xs xl:col-span-5">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">
                    Batch Results ({batchResults.length})
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Select any row to view its full feature vector.
                  </CardDescription>
                </CardHeader>
                <CardContent className="divide-y divide-border/60 p-0">
                  {batchResults.map((item) => {
                    const isPhishing = item.label === "Phishing";
                    const isSelected = selectedBatchItem?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedBatchItem(item)}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50",
                          isSelected && "bg-blue-50/70 dark:bg-blue-950/30"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {isPhishing ? (
                            <ShieldAlert className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                          ) : (
                            <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          )}
                          <span className="truncate font-mono text-xs text-foreground">
                            {item.url}
                          </span>
                        </div>
                        <Badge
                          variant={isPhishing ? "destructive" : "secondary"}
                          className={cn(
                            "shrink-0 font-mono text-[11px] tabular-nums",
                            !isPhishing &&
                              "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          )}
                        >
                          {(item.probability * 100).toFixed(1)}%
                        </Badge>
                      </button>
                    );
                  })}
                </CardContent>
              </Card>

              <div className="xl:col-span-7">
                {selectedBatchItem ? (
                  <ResultCard result={selectedBatchItem} defaultExpanded />
                ) : null}
              </div>
            </div>
            </div>
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}
