"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Award,
  Database,
  GitCompare,
  Layers,
  Target,
} from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getModelPerformance } from "@/services/api";
import type { ModelMetrics, ModelPerformancePayload } from "@/types";
import { cn } from "@/lib/utils";

function formatPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function ConfusionMatrixGrid({ model }: { model: ModelMetrics }) {
  const cm = model.confusionMatrix;
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
            True Negative
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-emerald-950 tabular-nums dark:text-emerald-100">
            {cm.trueNegative}
          </p>
          <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400">
            Legitimate → Legitimate
          </p>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/60 dark:bg-amber-950/30">
          <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
            False Positive
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-amber-950 tabular-nums dark:text-amber-100">
            {cm.falsePositive}
          </p>
          <p className="text-[10px] text-amber-700/80 dark:text-amber-400">
            Legitimate → Phishing
          </p>
        </div>

        <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-900/60 dark:bg-rose-950/30">
          <p className="text-[11px] font-medium text-rose-800 dark:text-rose-300">
            False Negative
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-rose-950 tabular-nums dark:text-rose-100">
            {cm.falseNegative}
          </p>
          <p className="text-[10px] text-rose-700/80 dark:text-rose-400">
            Missed Phishing
          </p>
        </div>

        <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 dark:border-blue-900/60 dark:bg-blue-950/30">
          <p className="text-[11px] font-medium text-blue-800 dark:text-blue-300">
            True Positive
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-blue-950 tabular-nums dark:text-blue-100">
            {cm.truePositive}
          </p>
          <p className="text-[10px] text-blue-700/80 dark:text-blue-400">
            Phishing → Phishing
          </p>
        </div>
      </div>
    </div>
  );
}

export default function PerformancePage() {
  const [payload, setPayload] = useState<ModelPerformancePayload | null>(null);

  useEffect(() => {
    getModelPerformance().then(setPayload);
  }, []);

  if (!payload) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        Loading model evaluation metrics...
      </div>
    );
  }

  const primary = payload.models.find((m) => m.isPrimary) ?? payload.models[0];
  const maxImportance = Math.max(
    ...payload.featureImportances.map((f) => f.importance),
    0.01
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Model Performance
            </h1>
            <Badge variant="outline" className="font-mono text-[11px]">
              {payload.source === "api" ? "Live Evaluation API" : "Reference Baseline"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Evaluation comparison between Random Forest and Logistic Regression from{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              src/evaluate.py
            </code>{" "}
            on{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              {payload.datasetName}
            </code>
            .
          </p>
        </div>
      </div>

      {/* Primary Model KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Accuracy"
          value={formatPct(primary.accuracy)}
          sublabel={primary.name}
          icon={Target}
          tone="accent"
        />
        <StatCard
          label="F1 Score"
          value={formatPct(primary.f1Score)}
          sublabel={`Precision ${formatPct(primary.precision)} • Recall ${formatPct(primary.recall)}`}
          icon={Award}
          tone="safe"
        />
        <StatCard
          label="ROC-AUC"
          value={formatPct(primary.rocAuc)}
          sublabel="Discrimination capability"
          icon={Activity}
          tone="safe"
        />
        <StatCard
          label="Dataset Split"
          value={`${payload.trainSamples.toLocaleString()} / ${payload.testSamples.toLocaleString()}`}
          sublabel={`${payload.totalSamples.toLocaleString()} total samples (80/20)`}
          icon={Database}
          tone="neutral"
        />
      </section>

      {/* Model Comparison Cards */}
      <section className="grid gap-6 lg:grid-cols-2">
        {payload.models.map((model) => (
          <Card
            key={model.id}
            className={cn(
              "border-border/80 shadow-xs",
              model.isPrimary && "border-blue-200 dark:border-blue-900/70"
            )}
          >
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <GitCompare className="size-4 text-blue-600 dark:text-blue-400" />
                    <CardTitle className="text-base">{model.name}</CardTitle>
                  </div>
                  <CardDescription className="text-xs">
                    {model.notes}
                  </CardDescription>
                </div>
                {model.isPrimary ? (
                  <Badge className="bg-blue-600 text-white">Production</Badge>
                ) : (
                  <Badge variant="outline">Baseline</Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="grid grid-cols-5 gap-2 rounded-xl border border-border/70 bg-muted/35 p-3 text-center">
                {[
                  { label: "Acc", val: model.accuracy },
                  { label: "Prec", val: model.precision },
                  { label: "Rec", val: model.recall },
                  { label: "F1", val: model.f1Score },
                  { label: "AUC", val: model.rocAuc },
                ].map((metric) => (
                  <div key={metric.label}>
                    <p className="text-[11px] font-medium text-muted-foreground">
                      {metric.label}
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-foreground tabular-nums">
                      {formatPct(metric.val)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Confusion Matrix (n = {payload.testSamples.toLocaleString()})
                  </p>
                  <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    Specificity{" "}
                    {(
                      (model.confusionMatrix.trueNegative /
                        Math.max(
                          1,
                          model.confusionMatrix.trueNegative +
                            model.confusionMatrix.falsePositive
                        )) *
                      100
                    ).toFixed(1)}
                    % • FPR{" "}
                    {(
                      (model.confusionMatrix.falsePositive /
                        Math.max(
                          1,
                          model.confusionMatrix.trueNegative +
                            model.confusionMatrix.falsePositive
                        )) *
                      100
                    ).toFixed(1)}
                    %
                  </p>
                </div>
                <ConfusionMatrixGrid model={model} />
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Side-by-Side Visual Metric Comparison */}
      {payload.models.length >= 2 ? (() => {
        const baseline = payload.models.find((m) => m.id !== primary.id) ?? payload.models[1];
        return (
        <Card className="border-border/80 bg-card/95 shadow-xs">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">
                  Head-to-Head Metric Comparison
                </CardTitle>
                <CardDescription className="text-xs">
                  Visual comparison across held-out stratified test split (
                  {payload.testSamples.toLocaleString()} URLs).
                </CardDescription>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="size-2.5 rounded-full bg-blue-600" />
                  {primary.name}
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                  <span className="size-2.5 rounded-full bg-slate-400 dark:bg-slate-600" />
                  {baseline.name}
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {(
              [
                { key: "accuracy", label: "Accuracy" },
                { key: "precision", label: "Precision" },
                { key: "recall", label: "Recall" },
                { key: "f1Score", label: "F1 Score" },
                { key: "rocAuc", label: "ROC-AUC" },
              ] as const
            ).map((row) => {
              const rfVal = primary[row.key];
              const lrVal = baseline[row.key];
              const delta = (rfVal - lrVal) * 100;
              return (
                <div key={row.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {row.label}
                    </span>
                    <span className="font-mono text-[11px] text-emerald-600 tabular-nums dark:text-emerald-400">
                      {delta >= 0 ? `+${delta.toFixed(1)}%` : `${delta.toFixed(1)}%`} advantage
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-500"
                          style={{ width: `${rfVal * 100}%` }}
                        />
                      </div>
                      <span className="w-12 text-right font-mono text-[11px] font-semibold tabular-nums">
                        {formatPct(rfVal)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-slate-400 transition-all duration-500 dark:bg-slate-600"
                          style={{ width: `${lrVal * 100}%` }}
                        />
                      </div>
                      <span className="w-12 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                        {formatPct(lrVal)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
        );
      })() : null}

      {/* Feature Importance Ranking */}
      <Card className="border-border/80 shadow-xs">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Layers className="size-4 text-blue-600 dark:text-blue-400" />
            <CardTitle className="text-base">
              Random Forest Feature Importance (16 Lexical Features)
            </CardTitle>
          </div>
          <CardDescription className="text-xs">
            Relative contribution of each extracted URL attribute from{" "}
            <code className="rounded bg-muted px-1 py-0.5 font-mono">
              src/preprocessing.py
            </code>{" "}
            and{" "}
            <code className="rounded bg-muted px-1 py-0.5 font-mono">
              rf.feature_importances_
            </code>
            .
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {payload.featureImportances.map((item, idx) => {
            const widthPct = Math.max(4, (item.importance / maxImportance) * 100);
            return (
              <div key={item.feature} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-5 font-mono text-[11px] text-muted-foreground tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="font-medium text-foreground">
                      {item.label}
                    </span>
                    <code className="hidden rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline">
                      {item.feature}
                    </code>
                  </div>
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {(item.importance * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      idx < 3
                        ? "bg-gradient-to-r from-blue-600 to-indigo-500"
                        : idx < 8
                        ? "bg-blue-500/85"
                        : "bg-slate-400 dark:bg-slate-600"
                    )}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
