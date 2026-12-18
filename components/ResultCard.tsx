"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Cpu,
  Globe,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FEATURE_METADATA } from "@/services/api";
import type { ScanResult, UrlFeatures } from "@/types";
import { cn } from "@/lib/utils";

interface ResultCardProps {
  result: ScanResult;
  defaultExpanded?: boolean;
}

function getFeatureSeverity(
  key: keyof UrlFeatures,
  val: number
): "danger" | "warning" | "normal" {
  if (key === "is_domain_ip" && val === 1) return "danger";
  if (key === "has_at_symbol" && val === 1) return "danger";
  if (key === "has_double_slash_redirect" && val === 1) return "danger";
  if (key === "hyphen_count" && val >= 3) return "danger";
  if (key === "subdomain_count" && val >= 2) return "danger";
  if (key === "entropy" && val >= 4.2) return "warning";
  if (key === "url_length" && val >= 75) return "warning";
  if (key === "trusted_tld" && val === 0) return "warning";
  if (key === "hyphen_count" && val >= 1) return "warning";
  return "normal";
}

function parseUrlParts(rawUrl: string) {
  const schemeMatch = rawUrl.match(/^([a-zA-Z]+):\/\//);
  const scheme = schemeMatch ? schemeMatch[1].toLowerCase() : "none";
  try {
    const parsed = new URL(rawUrl.includes("://") ? rawUrl : `http://${rawUrl}`);
    return {
      scheme,
      host: parsed.hostname || "—",
      path: parsed.pathname && parsed.pathname !== "/" ? parsed.pathname : "/",
      query: parsed.search || "none",
    };
  } catch {
    return { scheme, host: "—", path: "/", query: "none" };
  }
}

export function ResultCard({
  result,
  defaultExpanded = true,
}: ResultCardProps) {
  const [showFeatures, setShowFeatures] = useState(defaultExpanded);
  const [copied, setCopied] = useState(false);

  const isPhishing = result.label === "Phishing";
  const probabilityPercent = Math.round(result.probability * 1000) / 10;
  const parts = parseUrlParts(result.url);

  async function handleCopyReport() {
    const summary = JSON.stringify(
      {
        url: result.url,
        label: result.label,
        probability: result.probability,
        riskLevel: result.riskLevel,
        source: result.source,
        features: result.features,
      },
      null,
      2
    );
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  }

  return (
    <Card
      className={cn(
        "overflow-hidden border bg-card/95 shadow-xs transition-all duration-200",
        isPhishing
          ? "border-rose-200/90 dark:border-rose-900/60"
          : "border-emerald-200/90 dark:border-emerald-900/60"
      )}
    >
      <div
        className={cn(
          "h-1.5 w-full",
          isPhishing
            ? "bg-gradient-to-r from-rose-500 via-rose-600 to-orange-500"
            : "bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-500"
        )}
      />
      <CardHeader className="gap-3 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl shadow-2xs",
                isPhishing
                  ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
              )}
            >
              {isPhishing ? (
                <ShieldAlert className="size-5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="size-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-lg font-semibold">
                  {isPhishing ? "Phishing Threat Detected" : "Legitimate URL"}
                </CardTitle>
                <Badge
                  variant={isPhishing ? "destructive" : "secondary"}
                  className={cn(
                    !isPhishing &&
                      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  )}
                >
                  {result.riskLevel} Risk
                </Badge>
                <Badge variant="outline" className="font-mono text-[11px]">
                  {result.source === "api" ? "Live ML API" : "Lexical Engine"}
                </Badge>
              </div>
              <CardDescription className="flex items-center gap-1.5 font-mono text-xs break-all text-foreground/80">
                <Globe className="size-3.5 shrink-0 text-muted-foreground" />
                {result.url}
              </CardDescription>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="text-left sm:text-right">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Phishing Probability
              </p>
              <p
                className={cn(
                  "font-mono text-2xl font-bold tabular-nums",
                  isPhishing
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-600 dark:text-emerald-400"
                )}
              >
                {probabilityPercent.toFixed(1)}%
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => void handleCopyReport()}
              aria-label="Copy JSON scan report"
              title="Copy JSON scan report"
              className="mt-0.5 shrink-0"
            >
              {copied ? (
                <Check className="size-3.5 text-emerald-600" />
              ) : (
                <Copy className="size-3.5" />
              )}
            </Button>
          </div>
        </div>

        {/* Confidence Gauge with Threshold Markers */}
        <div className="space-y-1.5 pt-1">
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                isPhishing
                  ? "bg-gradient-to-r from-amber-500 to-rose-600"
                  : probabilityPercent >= 25
                  ? "bg-amber-500"
                  : "bg-emerald-600"
              )}
              style={{ width: `${Math.max(3, probabilityPercent)}%` }}
            />
            <span
              aria-hidden="true"
              title="50% Decision Boundary"
              className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-foreground/35"
            />
            <span
              aria-hidden="true"
              title="80% Critical Threshold"
              className="absolute top-0 bottom-0 left-[80%] w-px bg-foreground/25"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Cpu className="size-3.5" />
              Host:{" "}
              <span className="font-mono text-foreground">{result.hostname}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <Clock className="size-3.5" />
              {result.latencyMs}ms •{" "}
              {new Date(result.scannedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        </div>

        {/* URL Anatomy Strip */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/70 bg-muted/35 p-2.5 text-[11px] sm:grid-cols-4">
          <div className="min-w-0">
            <span className="font-medium text-muted-foreground">Scheme: </span>
            <span
              className={cn(
                "font-mono font-semibold",
                parts.scheme === "http"
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-foreground"
              )}
            >
              {parts.scheme}
            </span>
          </div>
          <div className="min-w-0 truncate">
            <span className="font-medium text-muted-foreground">Host: </span>
            <span className="font-mono font-semibold text-foreground">
              {parts.host}
            </span>
          </div>
          <div className="min-w-0 truncate">
            <span className="font-medium text-muted-foreground">Path: </span>
            <span className="font-mono font-semibold text-foreground">
              {parts.path}
            </span>
          </div>
          <div className="min-w-0 truncate">
            <span className="font-medium text-muted-foreground">Query: </span>
            <span className="font-mono font-semibold text-foreground">
              {parts.query}
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 border-t border-border/60 pt-4">
        {/* Diagnostic Risk Signals */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Detected Structural Signals ({result.signals.length})
          </h4>
          <div className="grid gap-2 sm:grid-cols-2">
            {result.signals.map((signal) => (
              <div
                key={signal.id}
                className={cn(
                  "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-xs transition-colors",
                  signal.severity === "danger" &&
                    "border-rose-200 bg-rose-50/70 text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-100",
                  signal.severity === "warning" &&
                    "border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100",
                  signal.severity === "safe" &&
                    "border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100"
                )}
              >
                {signal.severity === "safe" ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertTriangle
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      signal.severity === "danger"
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-amber-600 dark:text-amber-400"
                    )}
                  />
                )}
                <div className="space-y-0.5">
                  <p className="font-semibold">{signal.label}</p>
                  <p className="leading-relaxed opacity-85">{signal.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 16-Feature ML Vector Inspector */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Extracted ML Feature Vector (16 Features)
            </h4>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowFeatures((prev) => !prev)}
              className="h-7 gap-1 text-xs"
            >
              {showFeatures ? (
                <>
                  Hide vector <ChevronUp className="size-3.5" />
                </>
              ) : (
                <>
                  Inspect vector <ChevronDown className="size-3.5" />
                </>
              )}
            </Button>
          </div>

          {showFeatures ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {FEATURE_METADATA.map((item) => {
                const rawVal = result.features[item.key];
                const severity = getFeatureSeverity(item.key, Number(rawVal));
                const formatted =
                  item.key === "entropy"
                    ? Number(rawVal).toFixed(2)
                    : String(rawVal);

                return (
                  <div
                    key={item.key}
                    title={item.description}
                    className={cn(
                      "rounded-lg border px-3 py-2 transition-colors",
                      severity === "danger" &&
                        "border-rose-300/80 bg-rose-50/60 dark:border-rose-900/70 dark:bg-rose-950/25",
                      severity === "warning" &&
                        "border-amber-300/80 bg-amber-50/60 dark:border-amber-900/70 dark:bg-amber-950/25",
                      severity === "normal" &&
                        "border-border/70 bg-muted/35 hover:bg-muted/60"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="truncate text-[11px] font-medium text-muted-foreground">
                        {item.label}
                      </p>
                      {severity !== "normal" ? (
                        <span
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            severity === "danger" ? "bg-rose-500" : "bg-amber-500"
                          )}
                        />
                      ) : null}
                    </div>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                      {formatted}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
