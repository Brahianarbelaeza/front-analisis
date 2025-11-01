export interface Article {
  id: string;
  title: string;
  index?: number;
  authors?: string[];
  abstract?: string;
  keywords?: string[];
  source?: string;
  year?: number | string;
}

// OpenAPI spec ArticleItem (from backend). Keep separate to reflect exact backend shape.
export interface ArticleItem {
  authors?: string; // spec uses string
  index?: number;
  key?: string;
  snippet?: string;
  title?: string;
  year?: string;
}

export interface ArticlesResponse {
  articles: ArticleItem[];
  bib?: string;
  n_available?: number;
}

export interface SimilarityResult {
  algorithm: string;
  score: number;
  details?: string;
}

export interface KeywordFrequency {
  word: string;
  frequency: number;
}

export type ApiError = { message?: string };

// Response for run/r1
export interface RunR1Response {
  output: string;
  status: string;
}

// Structures for run/r3 response
export interface CandidateStat {
  candidate: string;
  freq_in_seed_docs: number;
  freq_total: number;
  precision: number;
}

export interface SeedCount {
  count: number;
  seed: string;
}

export interface RunR3Response {
  bib: string;
  candidate_stats: CandidateStat[];
  candidates: string[];
  n_docs: number;
  out_files: { [k: string]: string };
  seed_counts: SeedCount[];
  seeds_used: string[];
  status: string;
}

// Run R1 request/response
export interface RunR1Request {
  bib?: string; // ruta al .bib
}

export interface RunR1ResponseFull {
  error?: string | null;
  output: string;
  status: string;
}

// Run R2
export interface RunR2ResultItem {
  error?: string;
  matrix?: number[][];
  skipped?: string;
  status?: string;
  summary?: Record<string, any>;
}

export interface RunR2Response {
  bib?: string;
  n_abstracts_used?: number;
  results?: Record<string, RunR2ResultItem>;
  selected_indices?: number[];
}

// RunR2 POST request shape (new OpenAPI extension) - compare N articles
export interface RunR2Request {
  bib?: string;
  limit?: number;
  indices?: number[];
  keys?: string[];
  all?: boolean;
}

// More specific R2 compare shapes (matrix + summary + labels)
export interface RunR2CompareSummary {
  n?: number;
  avg_pairwise?: number | null;
  median_pairwise?: number | null;
  top_5?: number[];
}

export interface RunR2CompareResultItem {
  status?: string;
  summary?: RunR2CompareSummary;
  matrix?: number[][];
  error?: string;
  skipped?: string;
}

export interface RunR2CompareResponse {
  status?: string;
  bib?: string;
  n_entries?: number;
  selected_indices?: number[];
  labels?: string[];
  results?: Record<string, RunR2CompareResultItem>;
}

// Run R3 request type
export interface RunR3Request {
  bib?: string;
  max_new?: number;
  out?: string;
  seeds?: string;
}

// Seeds upload request/response (matches OpenAPI /seeds)
export interface SeedsUploadRequest {
  seeds: string[];
  save_to?: string;
  category?: string;
}

export interface SeedsUploadResponse {
  status: string;
  n_seeds?: number;
  path?: string;
  category?: string;
}
