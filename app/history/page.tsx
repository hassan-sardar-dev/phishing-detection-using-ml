"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  CheckCircle2,
  Download,
  Search,
  ShieldAlert,
  Trash2,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  clearScanHistory,
  deleteScanFromHistory,
  getScanHistory,
  getScanHistoryServerSnapshot,
  subscribeScanHistory,
} from "@/services/api";
import type { PredictionLabel } from "@/types";
import { cn } from "@/lib/utils";

type FilterMode = "All" | PredictionLabel;

export default function HistoryPage() {
  const items = useSyncExternalStore(
    subscribeScanHistory,
    getScanHistory,
    getScanHistoryServerSnapshot
  );
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== "All" && item.label !== filter) return false;
      if (!q) return true;
      return (
        item.url.toLowerCase().includes(q) ||
        item.hostname.toLowerCase().includes(q)
      );
    });
  }, [items, query, filter]);

  const selected = useMemo(() => {
    if (selectedId) {
      const match = filteredItems.find((item) => item.id === selectedId);
      if (match) return match;
    }
    return filteredItems[0] ?? null;
  }, [filteredItems, selectedId]);

  function handleDelete(id: string) {
    deleteScanFromHistory(id);
    if (selectedId === id) {
      setSelectedId(null);
    }
  }

  function handleClearAll() {
    clearScanHistory();
    setSelectedId(null);
  }

  function handleExportCsv() {
    if (filteredItems.length === 0) return;

    const headers = [
      "scanned_at",
      "url",
      "hostname",
      "label",
      "probability",
      "risk_level",
      "entropy",
      "url_length",
      "source",
    ];

    const escapeCsv = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const rows = filteredItems.map((item) =>
      [
        item.scannedAt,
        item.url,
        item.hostname,
        item.label,
        item.probability,
        item.riskLevel,
        item.features.entropy,
        item.features.url_length,
        item.source,
      ]
        .map(escapeCsv)
        .join(",")
    );

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `phishtrap-scan-history-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Scan History
          </h1>
          <p className="text-sm text-muted-foreground">
            Audit past URL classifications, filter threats, and export logs as CSV.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={filteredItems.length === 0}
            className="gap-1.5"
          >
            <Download className="size-3.5" />
            Export CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClearAll}
            disabled={items.length === 0}
            className="gap-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400"
          >
            <Trash2 className="size-3.5" />
            Clear All
          </Button>
        </div>
      </div>

      {/* Search + Filter Controls */}
      <Card className="border-border/80 shadow-xs">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by URL or hostname..."
              aria-label="Search scan history"
              className="pl-9 text-sm"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(["All", "Phishing", "Legitimate"] as FilterMode[]).map((mode) => (
              <Button
                key={mode}
                type="button"
                size="sm"
                variant={filter === mode ? "default" : "outline"}
                onClick={() => setFilter(mode)}
                className={cn(
                  filter === mode && "bg-blue-600 text-white hover:bg-blue-700"
                )}
              >
                {mode}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="border-border/80 shadow-xs xl:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Recorded Scans ({filteredItems.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Click any entry to inspect its risk signals and 16-feature vector.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>URL / Host</TableHead>
                  <TableHead>Verdict</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => {
                  const isPhishing = item.label === "Phishing";
                  const isSelected = selected?.id === item.id;

                  return (
                    <TableRow
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={cn(
                        "cursor-pointer",
                        isSelected && "bg-blue-50/60 dark:bg-blue-950/30"
                      )}
                    >
                      <TableCell className="max-w-[260px]">
                        <div className="flex items-center gap-2.5">
                          {isPhishing ? (
                            <ShieldAlert className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                          ) : (
                            <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs font-medium text-foreground">
                              {item.url}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {new Date(item.scannedAt).toLocaleString([], {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={isPhishing ? "destructive" : "secondary"}
                          className={cn(
                            "text-[11px]",
                            !isPhishing &&
                              "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          )}
                        >
                          {item.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                        {(item.probability * 100).toFixed(1)}%
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(item.id);
                          }}
                          aria-label={`Delete scan for ${item.hostname}`}
                          className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-rose-600"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {filteredItems.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-10 text-center text-xs text-muted-foreground"
                    >
                      No scan records match your current filter.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="xl:col-span-5">
          {selected ? (
            <ResultCard result={selected} defaultExpanded={false} />
          ) : (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Select a scan record from the table to view its diagnostic report.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
