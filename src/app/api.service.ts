import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  Article,
  SimilarityResult,
  KeywordFrequency,
  ArticlesResponse,
  RunR1Request,
  RunR1ResponseFull,
  RunR2Response,
  RunR2CompareResponse,
  RunR2Request,
  RunR3Request,
  RunR3Response
} from './models';
import { environment } from '../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  // Use environment variable for backend base URL
  private base = environment.backendUrl;

  constructor(private http: HttpClient) {}

  // existing API surface (if your backend exposes these)
  /**
   * List articles. Accepts optional query params 'bib' and 'limit'.
   */
  getArticles(bib?: string, limit?: number): Observable<ArticlesResponse> {
    const params: any = {};
    if (bib) params.bib = bib;
    if (limit !== undefined) params.limit = String(limit);
    return this.http.get<ArticlesResponse>(`${this.base}/articles`, { params });
  }

  analyzeSimilarity(ids: string[]): Observable<SimilarityResult[]> {
    return this.http.post<SimilarityResult[]>(`${this.base}/analyze/similarity`, { ids });
  }

  analyzeKeywords(category: string): Observable<KeywordFrequency[]> {
    return this.http.post<KeywordFrequency[]>(`${this.base}/analyze/keywords`, { category });
  }

  // Health check
  health(): Observable<{ status: string }> {
    return this.http.get<{ status: string }>(`${this.base}/health`);
  }

  // Trigger the R1 job (merge .bib). Accepts optional body { bib }
  runR1(body?: RunR1Request): Observable<RunR1ResponseFull> {
    return this.http.post<RunR1ResponseFull>(`${this.base}/run/r1`, body || {});
  }

  // Trigger the R3 job (POST) with optional body { bib, max_new, out, seeds }
  runR3(body?: RunR3Request): Observable<RunR3Response> {
    return this.http.post<RunR3Response>(`${this.base}/run/r3`, body || {});
  }

  // Trigger R2 (bibliometria) - GET with query params bib, limit, a, b
  runR2(bib?: string, limit?: number, a?: number, b?: number): Observable<RunR2CompareResponse> {
    const params: any = {};
    if (bib) params.bib = bib;
    if (limit !== undefined) params.limit = String(limit);
    if (a !== undefined) params.a = String(a);
    if (b !== undefined) params.b = String(b);
    return this.http.get<RunR2CompareResponse>(`${this.base}/run/r2`, { params });
  }

  // Trigger R2 via POST with a request body that may contain indices, keys or all
  runR2Post(body?: RunR2Request): Observable<RunR2CompareResponse> {
    return this.http.post<RunR2CompareResponse>(`${this.base}/run/r2`, body || {});
  }

  // If your backend serves files directly, provide convenience download helpers
  downloadFile(path: string) {
    // open a full URL constructed from backend base
    const url = `${this.base}/${path}`;
    window.open(url, '_blank');
  }

  // Download a unified .bib file (descargas/unificado.bib)
  downloadUnificado() {
    const url = `${this.base}/download/unificado`;
    window.open(url, '_blank');
  }

  // Download the duplicates .bib file (descargas/repetidos.bib)
  downloadRepetidos() {
    const url = `${this.base}/download/repetidos`;
    window.open(url, '_blank');
  }

  // Upload seed words to the backend (POST /seeds)
  // body may include { seeds: string[], category?: string }
  uploadSeeds(body: { seeds: string[]; category?: string }) {
    return this.http.post<import('./models').SeedsUploadResponse>(`${this.base}/seeds`, body);
  }

  // Get list of available seed categories (GET /seeds)
  getSeedCategories(): Observable<string[]> {
    return this.http.get<{ seed_categories?: string[] }>(`${this.base}/seeds`).pipe(
      map(res => res?.seed_categories ?? [])
    );
  }
}
