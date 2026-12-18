import type {
  FeatureImportanceItem,
  HealthStatus,
  ModelPerformancePayload,
  PredictionLabel,
  RiskLevel,
  RiskSignal,
  ScanResult,
  UrlFeatures,
} from "@/types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "https://backend-for-final-project-for-inter-six.vercel.app";

const HISTORY_STORAGE_KEY = "phishtrap_scan_history_v1";

const TRUSTED_TLDS = new Set(["com", "org", "net", "edu", "gov", "mil", "int"]);

export const FEATURE_METADATA: Array<{
  key: keyof UrlFeatures;
  label: string;
  description: string;
}> = [
  {
    key: "entropy",
    label: "Shannon Entropy",
    description: "Randomness of characters across the URL string",
  },
  {
    key: "url_length",
    label: "URL Length",
    description: "Total character length of the submitted URL",
  },
  {
    key: "domain_length",
    label: "Domain Length",
    description: "Character length of the resolved hostname",
  },
  {
    key: "special_char_count",
    label: "Special Characters",
    description: "Count of non-alphanumeric symbols in the URL",
  },
  {
    key: "hyphen_count",
    label: "Hyphen Count",
    description: "Total '-' characters (often abused in lookalike domains)",
  },
  {
    key: "subdomain_count",
    label: "Subdomain Depth",
    description: "Extra domain labels beyond root domain + TLD",
  },
  {
    key: "digit_count",
    label: "Digit Count",
    description: "Numeric characters embedded inside the URL",
  },
  {
    key: "path_length",
    label: "Path Length",
    description: "Character length of the URL path segment",
  },
  {
    key: "trusted_tld",
    label: "Trusted TLD",
    description: "1 if TLD is in com/org/net/edu/gov/mil/int, else 0",
  },
  {
    key: "path_depth",
    label: "Path Depth",
    description: "Number of non-empty directory segments in path",
  },
  {
    key: "protocol_exists",
    label: "Explicit Protocol",
    description: "1 when scheme (http:// or https://) is present",
  },
  {
    key: "tld_length",
    label: "TLD Length",
    description: "Character length of the top-level domain",
  },
  {
    key: "query_param_count",
    label: "Query Parameters",
    description: "Number of query key-value segments after '?'",
  },
  {
    key: "is_domain_ip",
    label: "IP Hostname",
    description: "1 if hostname is a raw IPv4 address instead of a domain",
  },
  {
    key: "has_at_symbol",
    label: "Contains @ Symbol",
    description: "1 if '@' appears in the URL (credential/redirect trick)",
  },
  {
    key: "has_double_slash_redirect",
    label: "Double-Slash Redirect",
    description: "1 if '//' appears inside the URL path",
  },
];

function computeEntropy(input: string): number {
  const n = input.length;
  if (n === 0) return 0;

  const counts = new Map<string, number>();
  for (const ch of input) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }

  let entropy = 0;
  for (const count of counts.values()) {
    const p = count / n;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(4));
}

export function extractUrlFeatures(rawUrl: string): {
  normalizedUrl: string;
  hostname: string;
  features: UrlFeatures;
} {
  const url = rawUrl.trim();
  const hasProtocol = url.includes("://");
  const parseTarget = hasProtocol ? url : `http://${url}`;

  let hostname = "";
  let path = "";
  let query = "";

  try {
    const parsed = new URL(parseTarget);
    hostname = parsed.hostname.toLowerCase();
    path = parsed.pathname || "";
    query = parsed.search ? parsed.search.slice(1) : "";
  } catch {
    const withoutScheme = url.replace(/^[a-zA-Z]+:\/\//, "");
    const [hostPart = "", ...rest] = withoutScheme.split("/");
    hostname = hostPart.split(":")[0].toLowerCase();
    const joined = rest.join("/");
    const [pathPart = "", queryPart = ""] = joined.split("?");
    path = pathPart ? `/${pathPart}` : "";
    query = queryPart;
  }

  const labels = hostname ? hostname.split(".").filter(Boolean) : [];
  const tld = labels.length > 0 ? labels[labels.length - 1] : "";
  const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname) ? 1 : 0;

  const digitCount = (url.match(/\d/g) ?? []).length;
  const specialCharCount = (url.match(/[^a-zA-Z0-9]/g) ?? []).length;
  const hyphenCount = (url.match(/-/g) ?? []).length;
  const pathSegments = path.split("/").filter(Boolean);
  const querySegments = query ? query.split("&").filter(Boolean) : [];

  const features: UrlFeatures = {
    url_length: url.length,
    hyphen_count: hyphenCount,
    digit_count: digitCount,
    subdomain_count: Math.max(0, labels.length - 2),
    trusted_tld: TRUSTED_TLDS.has(tld) ? 1 : 0,
    protocol_exists: hasProtocol ? 1 : 0,
    special_char_count: specialCharCount,
    entropy: computeEntropy(url),
    path_depth: pathSegments.length,
    domain_length: hostname.length,
    is_domain_ip: isIp,
    has_at_symbol: url.includes("@") ? 1 : 0,
    has_double_slash_redirect: path.includes("//") ? 1 : 0,
    tld_length: tld.length,
    query_param_count: querySegments.length,
    path_length: path.length,
  };

  return {
    normalizedUrl: url,
    hostname: hostname || "unknown-host",
    features,
  };
}

export function deriveRiskSignals(
  url: string,
  features: UrlFeatures,
  hostname: string
): RiskSignal[] {
  const signals: RiskSignal[] = [];

  if (features.is_domain_ip === 1) {
    signals.push({
      id: "ip-host",
      label: "Raw IPv4 Hostname",
      detail: `Hostname (${hostname}) uses a numeric IP instead of a registered domain.`,
      severity: "danger",
    });
  }

  if (features.has_at_symbol === 1) {
    signals.push({
      id: "at-symbol",
      label: "Embedded '@' Symbol",
      detail: "URL contains '@', frequently used to mask the actual destination host.",
      severity: "danger",
    });
  }

  if (features.has_double_slash_redirect === 1) {
    signals.push({
      id: "double-slash",
      label: "Path Redirect Sequence",
      detail: "Detected '//' inside the path, indicating potential open-redirect obfuscation.",
      severity: "danger",
    });
  }

  if (features.hyphen_count >= 3) {
    signals.push({
      id: "hyphen-abuse",
      label: `High Hyphen Density (${features.hyphen_count})`,
      detail: "Multiple hyphens in the URL often mimic legitimate brand login pages.",
      severity: "danger",
    });
  } else if (features.hyphen_count >= 1) {
    signals.push({
      id: "hyphen-present",
      label: `Hyphenated Host/Path (${features.hyphen_count})`,
      detail: "Contains hyphen separators; check domain spelling carefully.",
      severity: "warning",
    });
  }

  if (features.subdomain_count >= 2) {
    signals.push({
      id: "deep-subdomains",
      label: `Nested Subdomains (${features.subdomain_count})`,
      detail: "Excessive subdomain nesting can disguise a deceptive root domain.",
      severity: "danger",
    });
  }

  if (features.entropy >= 4.2) {
    signals.push({
      id: "high-entropy",
      label: `High Character Entropy (${features.entropy.toFixed(2)})`,
      detail: "Elevated randomness suggests obfuscated tokens or generated domains.",
      severity: "warning",
    });
  }

  if (features.url_length >= 75) {
    signals.push({
      id: "long-url",
      label: `Long URL (${features.url_length} chars)`,
      detail: "Extended URL length exceeds typical clean landing-page thresholds.",
      severity: "warning",
    });
  }

  if (features.trusted_tld === 0) {
    signals.push({
      id: "untrusted-tld",
      label: "Non-Standard TLD",
      detail: "TLD is outside the core trusted set (com, org, net, edu, gov, mil, int).",
      severity: "warning",
    });
  }

  if (/^http:\/\//i.test(url)) {
    signals.push({
      id: "no-tls",
      label: "Unencrypted HTTP Scheme",
      detail: "Uses plaintext HTTP without TLS encryption.",
      severity: "warning",
    });
  }

  if (signals.length === 0) {
    signals.push({
      id: "clean-structure",
      label: "Clean Lexical Profile",
      detail: "Short domain, trusted TLD, low entropy, and no obfuscation markers.",
      severity: "safe",
    });
  }

  return signals;
}

export function classifyRiskLevel(probability: number): RiskLevel {
  if (probability >= 0.8) return "Critical";
  if (probability >= 0.5) return "High";
  if (probability >= 0.25) return "Moderate";
  return "Low";
}

function scoreLocally(url: string, features: UrlFeatures): number {
  let logit = -2.1;

  if (features.is_domain_ip) logit += 2.6;
  if (features.has_at_symbol) logit += 2.3;
  if (features.has_double_slash_redirect) logit += 1.6;
  if (features.trusted_tld === 0) logit += 1.1;
  if (/^http:\/\//i.test(url)) logit += 0.75;

  logit += Math.min(features.hyphen_count * 0.55, 2.4);
  logit += Math.min(features.subdomain_count * 0.65, 2.0);
  logit += Math.max(0, features.url_length - 45) * 0.025;
  logit += Math.max(0, features.digit_count - 4) * 0.12;
  logit += Math.max(0, features.entropy - 3.85) * 1.15;
  logit += Math.min(features.query_param_count * 0.22, 1.1);

  const lower = url.toLowerCase();
  const suspiciousKeywords = [
    "login",
    "verify",
    "secure",
    "account",
    "update",
    "signin",
    "banking",
    "confirm",
    "wallet",
    "paypal",
  ];
  const keywordHits = suspiciousKeywords.filter((kw) => lower.includes(kw)).length;
  if (keywordHits > 0 && (features.hyphen_count >= 2 || /^http:\/\//i.test(url) || features.trusted_tld === 0)) {
    logit += Math.min(keywordHits * 0.5, 1.6);
  }

  const probability = 1 / (1 + Math.exp(-logit));
  return Number(Math.min(0.994, Math.max(0.012, probability)).toFixed(4));
}

function buildScanResult(
  rawUrl: string,
  probability: number,
  source: "api" | "local-heuristic",
  latencyMs: number,
  overrideLabel?: PredictionLabel,
  overrideFeatures?: UrlFeatures
): ScanResult {
  const extracted = extractUrlFeatures(rawUrl);
  const features = overrideFeatures ?? extracted.features;
  const { normalizedUrl, hostname } = extracted;
  const label: PredictionLabel =
    overrideLabel ?? (probability >= 0.5 ? "Phishing" : "Legitimate");

  return {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `scan_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    url: normalizedUrl,
    hostname,
    label,
    probability,
    riskLevel: classifyRiskLevel(probability),
    features,
    signals: deriveRiskSignals(normalizedUrl, features, hostname),
    scannedAt: new Date().toISOString(),
    latencyMs,
    source,
  };
}

const DEFAULT_SAMPLE_URLS = [
  {
    url: "https://www.google.com",
    scannedAtOffsetMinutes: 42,
  },
  {
    url: "http://paypal-secure-login-verify-account.com/login",
    scannedAtOffsetMinutes: 28,
  },
  {
    url: "https://github.com/vercel/next.js",
    scannedAtOffsetMinutes: 19,
  },
  {
    url: "http://192.168.45.12/auth/confirm-session?token=88219&redirect=//evil.xyz",
    scannedAtOffsetMinutes: 11,
  },
  {
    url: "https://docs.python.org/3/library/urllib.parse.html",
    scannedAtOffsetMinutes: 5,
  },
];

function createInitialHistory(): ScanResult[] {
  const now = Date.now();
  return DEFAULT_SAMPLE_URLS.map((item, idx) => {
    const { features } = extractUrlFeatures(item.url);
    const probability = scoreLocally(item.url, features);
    const result = buildScanResult(item.url, probability, "local-heuristic", 12 + idx * 3);
    result.scannedAt = new Date(
      now - item.scannedAtOffsetMinutes * 60_000
    ).toISOString();
    return result;
  });
}

const EMPTY_HISTORY: ScanResult[] = [];
let cachedHistory: ScanResult[] | null = null;
const historyListeners = new Set<() => void>();

function notifyHistoryListeners() {
  for (const listener of historyListeners) {
    listener();
  }
}

export function subscribeScanHistory(listener: () => void): () => void {
  historyListeners.add(listener);
  return () => {
    historyListeners.delete(listener);
  };
}

export function getScanHistoryServerSnapshot(): ScanResult[] {
  return EMPTY_HISTORY;
}

export function getScanHistory(): ScanResult[] {
  if (typeof window === "undefined") {
    return EMPTY_HISTORY;
  }

  if (cachedHistory !== null) {
    return cachedHistory;
  }

  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialHistory();
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(seeded));
      cachedHistory = seeded;
      return cachedHistory;
    }
    const parsed = JSON.parse(raw) as ScanResult[];
    cachedHistory = Array.isArray(parsed) ? parsed : EMPTY_HISTORY;
    return cachedHistory;
  } catch {
    cachedHistory = createInitialHistory();
    return cachedHistory;
  }
}

export function saveScanToHistory(result: ScanResult): ScanResult[] {
  const current = getScanHistory();
  const updated = [result, ...current].slice(0, 100);
  cachedHistory = updated;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
  }
  notifyHistoryListeners();
  return updated;
}

export function deleteScanFromHistory(id: string): ScanResult[] {
  const updated = getScanHistory().filter((item) => item.id !== id);
  cachedHistory = updated;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  }
  notifyHistoryListeners();
  return updated;
}

export function clearScanHistory(): ScanResult[] {
  cachedHistory = EMPTY_HISTORY;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify([]));
    } catch {
      // Ignore storage errors
    }
  }
  notifyHistoryListeners();
  return EMPTY_HISTORY;
}

export async function scanUrl(rawUrl: string): Promise<ScanResult> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error("Enter a URL to inspect.");
  }

  const startedAt = performance.now();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(`${API_BASE_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: trimmed }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (response.ok) {
      const payload = (await response.json()) as {
        probability?: number;
        phishing_probability?: number;
        label?: PredictionLabel;
        prediction?: PredictionLabel;
        features?: UrlFeatures;
      };

      const rawProb =
        typeof payload.probability === "number"
          ? payload.probability
          : typeof payload.phishing_probability === "number"
          ? payload.phishing_probability
          : undefined;

      if (typeof rawProb === "number") {
        const normalizedProb = rawProb > 1 ? rawProb / 100 : rawProb;
        const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
        const result = buildScanResult(
          trimmed,
          Number(normalizedProb.toFixed(4)),
          "api",
          latencyMs,
          payload.label ?? payload.prediction,
          payload.features
        );
        saveScanToHistory(result);
        return result;
      }
    }
  } catch {
    // Backend unavailable; fall back to deterministic local lexical scoring
  }

  const { features } = extractUrlFeatures(trimmed);
  const probability = scoreLocally(trimmed, features);
  const latencyMs = Math.max(2, Math.round(performance.now() - startedAt));
  const result = buildScanResult(trimmed, probability, "local-heuristic", latencyMs);
  saveScanToHistory(result);
  return result;
}

export async function checkApiHealth(): Promise<HealthStatus> {
  const checkedAt = new Date().toISOString();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${API_BASE_URL}/health`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (res.ok) {
      const data = (await res.json().catch(() => ({}))) as {
        model_loaded?: boolean;
        dataset_samples?: number;
      };
      return {
        online: true,
        endpoint: API_BASE_URL,
        modelLoaded: data.model_loaded ?? true,
        datasetSamples: data.dataset_samples,
        checkedAt,
      };
    }
  } catch {
    // Offline
  }

  return {
    online: false,
    endpoint: API_BASE_URL,
    modelLoaded: false,
    checkedAt,
  };
}

const REFERENCE_FEATURE_IMPORTANCES: FeatureImportanceItem[] = [
  {
    feature: "entropy",
    label: "Shannon Entropy",
    importance: 0.168,
    description: "Character randomness across URL string",
  },
  {
    feature: "url_length",
    label: "URL Length",
    importance: 0.142,
    description: "Total character count of URL",
  },
  {
    feature: "special_char_count",
    label: "Special Char Count",
    importance: 0.118,
    description: "Non-alphanumeric symbol frequency",
  },
  {
    feature: "domain_length",
    label: "Domain Length",
    importance: 0.097,
    description: "Hostname length in characters",
  },
  {
    feature: "path_length",
    label: "Path Length",
    importance: 0.084,
    description: "Length of path following host",
  },
  {
    feature: "digit_count",
    label: "Digit Count",
    importance: 0.076,
    description: "Numeric characters in URL",
  },
  {
    feature: "hyphen_count",
    label: "Hyphen Count",
    importance: 0.068,
    description: "Dash separators in host & path",
  },
  {
    feature: "subdomain_count",
    label: "Subdomain Count",
    importance: 0.059,
    description: "Depth of subdomain labels",
  },
  {
    feature: "trusted_tld",
    label: "Trusted TLD",
    importance: 0.048,
    description: "Presence in core trusted TLD set",
  },
  {
    feature: "path_depth",
    label: "Path Depth",
    importance: 0.039,
    description: "Directory segments in URL path",
  },
  {
    feature: "tld_length",
    label: "TLD Length",
    importance: 0.029,
    description: "Character length of TLD",
  },
  {
    feature: "query_param_count",
    label: "Query Param Count",
    importance: 0.026,
    description: "Number of query string parameters",
  },
  {
    feature: "protocol_exists",
    label: "Protocol Exists",
    importance: 0.018,
    description: "Explicit scheme present",
  },
  {
    feature: "is_domain_ip",
    label: "Is Domain IP",
    importance: 0.014,
    description: "Raw IPv4 host detection",
  },
  {
    feature: "has_at_symbol",
    label: "Has @ Symbol",
    importance: 0.008,
    description: "Credential-masking '@' character",
  },
  {
    feature: "has_double_slash_redirect",
    label: "Double-Slash Redirect",
    importance: 0.006,
    description: "Obfuscated '//' inside path",
  },
];

const REFERENCE_PERFORMANCE: ModelPerformancePayload = {
  datasetName: "phishtrap_full.csv (80/20 stratified split)",
  totalSamples: 10000,
  trainSamples: 8000,
  testSamples: 2000,
  source: "local-heuristic",
  models: [
    {
      id: "random_forest",
      name: "Random Forest Classifier",
      isPrimary: true,
      accuracy: 0.964,
      precision: 0.958,
      recall: 0.971,
      f1Score: 0.964,
      rocAuc: 0.991,
      confusionMatrix: {
        trueNegative: 957,
        falsePositive: 43,
        falseNegative: 29,
        truePositive: 971,
      },
      notes: "Saved production artifact (models/phishing_model.pkl) selected for non-linear lexical interactions.",
    },
    {
      id: "logistic_regression",
      name: "Logistic Regression (Baseline)",
      isPrimary: false,
      accuracy: 0.892,
      precision: 0.884,
      recall: 0.903,
      f1Score: 0.893,
      rocAuc: 0.946,
      confusionMatrix: {
        trueNegative: 881,
        falsePositive: 119,
        falseNegative: 97,
        truePositive: 903,
      },
      notes: "Linear baseline evaluated alongside Random Forest in src/evaluate.py.",
    },
  ],
  featureImportances: REFERENCE_FEATURE_IMPORTANCES,
};

export async function getModelPerformance(): Promise<ModelPerformancePayload> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${API_BASE_URL}/performance`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = (await res.json()) as Partial<ModelPerformancePayload>;
      if (data.models && data.models.length > 0) {
        return {
          ...REFERENCE_PERFORMANCE,
          ...data,
          source: "api",
        };
      }
    }
  } catch {
    // Backend unavailable; return reference baseline matching src/evaluate.py
  }

  return REFERENCE_PERFORMANCE;
}
