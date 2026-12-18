export type PredictionLabel = "Phishing" | "Legitimate";

export type RiskLevel = "Low" | "Moderate" | "High" | "Critical";

export type InferenceSource = "api" | "local-heuristic";

/**
 * Exact 16 lexical & structural URL features extracted by
 * `src/feature_extractor.py` and consumed by `src/preprocessing.py`.
 */
export interface UrlFeatures {
  url_length: number;
  hyphen_count: number;
  digit_count: number;
  subdomain_count: number;
  trusted_tld: 0 | 1;
  protocol_exists: 0 | 1;
  special_char_count: number;
  entropy: number;
  path_depth: number;
  domain_length: number;
  is_domain_ip: 0 | 1;
  has_at_symbol: 0 | 1;
  has_double_slash_redirect: 0 | 1;
  tld_length: number;
  query_param_count: number;
  path_length: number;
}

export interface RiskSignal {
  id: string;
  label: string;
  detail: string;
  severity: "safe" | "warning" | "danger";
}

export interface ScanResult {
  id: string;
  url: string;
  hostname: string;
  label: PredictionLabel;
  probability: number;
  riskLevel: RiskLevel;
  features: UrlFeatures;
  signals: RiskSignal[];
  scannedAt: string;
  latencyMs: number;
  source: InferenceSource;
}

export interface ConfusionMatrix {
  trueNegative: number;
  falsePositive: number;
  falseNegative: number;
  truePositive: number;
}

export interface ModelMetrics {
  id: "random_forest" | "logistic_regression";
  name: string;
  isPrimary: boolean;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  rocAuc: number;
  confusionMatrix: ConfusionMatrix;
  notes: string;
}

export interface FeatureImportanceItem {
  feature: keyof UrlFeatures;
  label: string;
  importance: number;
  description: string;
}

export interface ModelPerformancePayload {
  datasetName: string;
  totalSamples: number;
  trainSamples: number;
  testSamples: number;
  source: InferenceSource;
  models: ModelMetrics[];
  featureImportances: FeatureImportanceItem[];
}

export interface HealthStatus {
  online: boolean;
  endpoint: string;
  modelLoaded: boolean;
  datasetSamples?: number;
  checkedAt: string;
}
