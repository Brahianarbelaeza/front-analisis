import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { RouterOutlet } from '@angular/router';
import { ApiService } from './api.service';
import {
  Article,
  KeywordFrequency,
  SimilarityResult,
  RunR3Response,
  RunR1Response,
  ArticlesResponse,
  ArticleItem,
  SeedsUploadResponse,
  RunR2CompareResponse,
  RunR2CompareResultItem
} from './models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, RouterOutlet],
  template: `
    <nav class="navbar navbar-expand-lg navbar-dark bg-primary">
      <div class="container-fluid">
        <a class="navbar-brand" href="#">Analisis Bibliométrico</a>
        <div class="d-flex">
          <button class="btn btn-outline-light me-2" (click)="downloadUnified()">Descargar unificado</button>
          <button class="btn btn-outline-light me-2" (click)="downloadDuplicates()">Descargar duplicados</button>
          <button class="btn btn-outline-light me-2" (click)="checkHealth()">Health</button>
        </div>
      </div>
    </nav>

    <main class="container my-4">
      <div class="row mb-3">
        <div class="col-md-12">
          <div class="card">
            <div class="card-body d-flex align-items-center justify-content-between">
              <div>
                <strong>Backend health:</strong>
                <span class="ms-2">{{ healthStatus || 'unknown' }}</span>
              </div>
              <div>
                <small class="text-muted">Usa los botones del navbar para ejecutar los procesos en el backend.</small>
              </div>
            </div>
          </div>
        </div>
      </div>
      <!-- Error modal (shows centered alert when an error occurs) -->
      <div *ngIf="error" class="error-modal-overlay d-flex align-items-center justify-content-center">
        <div class="card p-3 border-danger text-center">
          <div class="mb-2"><strong class="text-danger">Error</strong></div>
          <div class="mb-3">{{ error }}</div>
          <div class="d-flex justify-content-center">
            <button class="btn btn-danger" (click)="error=null">Cerrar</button>
          </div>
        </div>
      </div>

      <!-- Loading modal overlay (blocks UI while loading) -->
      <div *ngIf="loading" class="loading-overlay d-flex align-items-center justify-content-center">
        <div class="card p-4 text-center">
          <div class="spinner-border text-primary mb-3" role="status"><span class="visually-hidden">Loading...</span></div>
          <div><strong>{{ loadingAction ? ('Cargando ' + loadingAction) : 'Cargando...' }}</strong></div>
        </div>
      </div>

      

      <!-- Row 1: r1 result full width -->
      <div class="row mt-3">
        <div class="col-12">
          <div class="card">
            <div class="card-header"><strong>Resultado r1</strong></div>
            <div class="card-body">
              <pre class="small">{{ r1Output || 'No hay salida de r1 aún.' }}</pre>
            </div>
          </div>
        </div>
      </div>

      <!-- Row 2: Articles list full width -->
      <div class="row mt-3">
        <div class="col-12">
          <div class="card">
            <div class="card-header d-flex justify-content-between align-items-center">
              <strong>Artículos</strong>
              <div>
                <button class="btn btn-sm btn-secondary" (click)="fetchArticles()">Refrescar</button>
              </div>
            </div>
            <div class="card-body p-0">
              <div class="articles-list">
                <table class="table table-hover mb-0">
                <thead class="table-light">
                  <tr>
                    <th style="width:40px"></th>
                    <th style="width:54px">Key</th>
                    <th style="width:60%">Título</th>
                    <th>Autores</th>
                    <th style="width:120px">Año</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let a of articles">
                    <td>
                      <input type="checkbox" [checked]="isSelected(a.id)" (change)="toggleSelection(a.id)" />
                    </td>
                    <td class="text-muted"><code>{{ a.id }}</code></td>
                    <td>
                      <div><strong>{{ a.title }}</strong></div>
                      <small class="text-muted">{{ (a.keywords || []).slice(0,5).join(', ') }}</small>
                      <div class="mt-1"><small>{{ a.abstract ? (a.abstract | slice:0:180) + '...' : '' }}</small></div>
                    </td>
                    <td>{{ a.authors?.join(', ') }}</td>
                    <td>{{ a.year }}</td>
                  </tr>
                  <tr *ngIf="articles.length === 0">
                    <td colspan="5" class="text-center p-3">No hay artículos. Refresca para intentar de nuevo.</td>
                  </tr>
                </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Row 3: Analysis of similarity full width (button moved here) -->
      <div class="row mt-3">
        <div class="col-12">
          <div class="card mb-3">
            <div class="card-header d-flex justify-content-between align-items-center">
              <strong>Análisis de similitud</strong>
              <div>
                <button class="btn btn-sm btn-success me-2" (click)="analyzeSimilarity()">Analizar similitud</button>
              </div>
            </div>
            <div class="card-body">
              <p class="small text-muted">Selecciona 2 o más artículos y pulsa "Analizar similitud". Los algoritmos (backend) devolverán los resultados por algoritmo.</p>

              <div class="analysis-list">
                <div *ngIf="matrixResults?.length; else noMatrixResults">
                  <div *ngFor="let r of matrixResults" class="mb-3">
                  <div class="d-flex justify-content-between align-items-center">
                    <div><strong>{{ r.algorithm }}</strong></div>
                    <div>
                      <button class="btn btn-sm btn-outline-secondary me-2" (click)="downloadMatrixCSV(r)">Descargar CSV</button>
                      <button class="btn btn-sm btn-outline-secondary" (click)="toggleMatrixCollapse(r)">{{ isCollapsed(r) ? 'Mostrar' : 'Ocultar' }}</button>
                    </div>
                  </div>
                  <div class="small text-muted" *ngIf="r.summary">{{ r.summary?.n ? ('n=' + r.summary.n + ', avg=' + (r.summary?.avg_pairwise ?? '-')) : '' }}</div>

                  <div [hidden]="isCollapsed(r)" class="matrix-table mt-2 table-responsive" *ngIf="r.matrix?.length">
                    <table class="table table-bordered table-sm mb-0">
                      <thead>
                        <tr>
                          <th></th>
                          <th *ngFor="let lbl of (r.labels || [])">{{ lbl }}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr *ngFor="let row of r.matrix; let i = index">
                          <th>{{ (r.labels || [])[i] || i }}</th>
                          <td *ngFor="let val of row">{{ val }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <hr />
                </div>
                </div>
                <ng-template #noMatrixResults>
                  <div class="text-muted">No hay resultados aún.</div>
                </ng-template>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Row 4: r3 full width; create-category moved to modal -->
      <div class="row mt-3">
        <div class="col-12">
          <div class="card">
            <div class="card-header d-flex justify-content-between align-items-center">
              <strong>Análisis de frecuencia</strong>
              <div class="d-flex gap-2 align-items-center">
                <label class="form-label me-2 mb-0">Categoría:</label>
                <select class="form-select form-select-sm w-auto" [(ngModel)]="r3SelectedCategory">
                  <option value="">-- Seleccionar categoría --</option>
                  <option *ngFor="let c of seedCategories" [value]="c">{{ c }}</option>
                </select>
                <button class="btn btn-sm btn-primary" (click)="runR3()">Ejecutar análisis de frecuencia</button>
                <button class="btn btn-sm btn-outline-secondary" (click)="openCreateCategoryModal()">Crear categoría</button>
              </div>
            </div>
            <div class="card-body">
              <div class="analysis-list">
                <div *ngIf="r3Response">
                <div class="mb-2"><strong>Bib:</strong> {{ r3Response.bib }}</div>
                <div class="mb-2"><strong>N docs:</strong> {{ r3Response.n_docs }}</div>
                <div *ngIf="r3Response.candidate_stats?.length">
                  <table class="table table-sm">
                    <thead>
                      <tr>
                        <th>Candidate</th>
                        <th>freq_in_seed_docs</th>
                        <th>freq_total</th>
                        <th>precision</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr *ngFor="let c of r3Response.candidate_stats">
                        <td>{{ c.candidate }}</td>
                        <td>{{ c.freq_in_seed_docs }}</td>
                        <td>{{ c.freq_total }}</td>
                        <td>{{ c.precision | number:'1.3-6' }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <div *ngIf="!r3Response" class="text-muted">No hay resultados r3 aún.</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Create Category Modal -->
      <div *ngIf="showCreateCategoryModal" class="modal-overlay d-flex align-items-center justify-content-center">
        <div class="card p-3" style="min-width:320px; max-width:90vw;">
          <div class="card-header d-flex justify-content-between align-items-center">
            <strong>Crear categoría</strong>
            <button class="btn-close" aria-label="Close" (click)="closeCreateCategoryModal()"></button>
          </div>
          <div class="card-body">
            <div class="mb-2">
              <label class="form-label">Nombre de la categoría</label>
              <input class="form-control" [(ngModel)]="newCategoryName" placeholder="ej: education" />
            </div>
            <div class="mb-2">
              <label class="form-label">Palabras semilla (separadas por comas o saltos de línea)</label>
              <textarea class="form-control" rows="4" [(ngModel)]="seedsText" placeholder="ai, generative, chatgpt"></textarea>
            </div>
            <div class="d-flex justify-content-end gap-2">
              <button class="btn btn-secondary" (click)="closeCreateCategoryModal()">Cancelar</button>
              <button class="btn btn-primary" (click)="uploadSeeds()">Crear categoría</button>
            </div>
          </div>
        </div>
      </div>

      </div>

    </main>

    <router-outlet></router-outlet>
  `,
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title = 'Análisis bibliométrico';

  articles: Article[] = [];
  selectedIds = new Set<string>();
  loading = false;
  error: string | null = null;

  similarityResults: SimilarityResult[] | null = null;
  // matrix-aware results from run/r2
  matrixResults: Array<{ algorithm: string; matrix: number[][]; labels?: string[]; summary?: any }> | null = null;
  private collapsedAlgs = new Set<string>();
  keywordFrequencies: KeywordFrequency[] | null = null;
  // seeds UI state
  seedsText: string = '';
  seedsResponse: SeedsUploadResponse | null = null;
  // categories
  seedCategories: string[] = [];
  seedsCategory: string = '';
  newCategoryName: string = '';
  // selected category for running r3 (must be an existing category)
  r3SelectedCategory: string = '';

  // new fields for run outputs
  healthStatus: string | null = null;
  r1Output: string | null = null;
  r3Response: RunR3Response | null = null;

  // UI fields
  categoryForKeywords = 'Concepts of Generative AI in Education';
  // Loading modal state
  loadingAction: string | null = null;

  constructor(private api: ApiService) {}

  // Helpers to control the modal-loading state
  startLoading(action: string) {
    this.loadingAction = action;
    this.loading = true;
  }

  stopLoading() {
    this.loading = false;
    this.loadingAction = null;
  }

  // Create-category modal control
  showCreateCategoryModal = false;

  openCreateCategoryModal() {
    // reset modal fields
    this.seedsText = '';
    this.newCategoryName = '';
    this.showCreateCategoryModal = true;
  }

  closeCreateCategoryModal() {
    this.showCreateCategoryModal = false;
  }

  ngOnInit(): void {
    this.fetchArticles();
    // fetch seed categories from backend
    this.api.getSeedCategories().subscribe({
      next: (res: string[]) => {
        this.seedCategories = res || [];
      },
      error: (err: any) => {
        console.warn('No se pudieron cargar categorías de seeds', err);
      }
    });
  }

  fetchArticles() {
    this.startLoading('lista de artículos');
    this.error = null;
    this.api.getArticles().subscribe({
      next: (res: ArticlesResponse) => {
        const items: ArticleItem[] = res?.articles || [];
        // Map backend ArticleItem shape into the frontend Article shape expected by the UI
        this.articles = items.map((it, idx) => ({
          id: it.key ?? `idx-${it.index ?? idx}`,
          index: it.index ?? idx,
          title: it.title ?? it.snippet ?? 'Sin título',
          // backend authors may be a single string; split into array if present
          authors: it.authors ? it.authors.split(',').map((s: string) => s.trim()) : [],
          abstract: it.snippet ?? '',
          keywords: [],
          source: undefined,
          year: it.year ? Number(it.year) : undefined
        } as Article));
  this.stopLoading();
      },
      error: (err: any) => {
        console.error(err);
        this.error = 'No se pudo cargar la lista de artículos. Revisa el backend.';
        this.stopLoading();
      }
    });
  }

  toggleSelection(id: string) {
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
  }

  isSelected(id: string) {
    return this.selectedIds.has(id);
  }

  analyzeSimilarity() {
    this.error = null;
    if (this.selectedIds.size < 2) {
      this.error = 'Selecciona al menos 2 artículos para comparar.';
      return;
    }
    // Map selected IDs back to Article objects
    const selected = Array.from(this.selectedIds)
      .map(id => this.articles.find(a => a.id === id))
      .filter(Boolean) as Article[];
    if (selected.length < 2) {
      this.error = 'No se pudieron resolver los artículos seleccionados.';
      return;
    }

    // Prefer sending numeric indices when all selected articles have an index; otherwise send keys
    const indices = selected.map(s => s.index).filter(i => i !== undefined) as number[];
    const keys = selected.map(s => s.id).filter(Boolean) as string[];

    const body: any = {};
    if (indices.length === selected.length) {
      body.indices = indices;
    } else if (keys.length === selected.length) {
      body.keys = keys;
    } else {
      // mixed or missing identifiers: send keys when available
      if (keys.length > 0) body.keys = keys;
      else {
        this.error = 'No hay identificadores válidos para los artículos seleccionados.';
        return;
      }
    }

  this.startLoading('análisis de similitud');
    this.api.runR2Post(body).subscribe({
      next: (res: RunR2CompareResponse) => {
        const results = res.results || {};
        this.matrixResults = Object.keys(results).map(k => {
          const item: RunR2CompareResultItem = results[k] as RunR2CompareResultItem;
          return {
            algorithm: k,
            matrix: item.matrix || [],
            labels: res.labels,
            summary: item.summary || null
          };
        });
        // reset collapsed state
        this.collapsedAlgs.clear();
  this.stopLoading();
      },
      error: (err: any) => {
        console.error(err);
  this.error = 'Error al ejecutar la comparación (r2).';
  this.stopLoading();
      }
    });
  }

  toggleMatrixCollapse(r: { algorithm: string }) {
    if (this.collapsedAlgs.has(r.algorithm)) this.collapsedAlgs.delete(r.algorithm);
    else this.collapsedAlgs.add(r.algorithm);
  }

  isCollapsed(r: { algorithm: string }) {
    return this.collapsedAlgs.has(r.algorithm);
  }

  downloadMatrixCSV(r: { algorithm: string; matrix: number[][]; labels?: string[] }) {
    const labels = r.labels || [];
    const rows: string[] = [];
    const header = ['""', ...labels.map(h => `"${h.replace(/"/g, '""')}"`)];
    rows.push(header.join(','));
    r.matrix.forEach((row, i) => {
      const rowLabel = labels[i] ? `"${labels[i].replace(/"/g, '""')}"` : `${i}`;
      const cells = row.map(c => (c === null || c === undefined) ? '' : String(c));
      rows.push([rowLabel, ...cells].join(','));
    });
    const csv = rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `matrix_${r.algorithm}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  analyzeKeywords() {
    this.error = null;
    this.startLoading('cálculo de frecuencias');
    this.api.analyzeKeywords(this.categoryForKeywords).subscribe({
      next: (res: KeywordFrequency[]) => {
        this.keywordFrequencies = res;
        this.stopLoading();
      },
      error: (err: any) => {
        console.error(err);
        this.error = 'Error al calcular frecuencias de palabras.';
        this.stopLoading();
      }
    });
  }

  downloadUnified() {
    // Use the backend endpoint to download the unified .bib
    this.api.downloadUnificado();
  }

  downloadDuplicates() {
    // Use the backend endpoint to download the duplicates .bib
    this.api.downloadRepetidos();
  }

  // Health check and run endpoints
  checkHealth() {
    this.api.health().subscribe({
      next: (res: { status: string }) => this.healthStatus = res?.status ?? 'unknown',
      error: (err: any) => this.healthStatus = 'error'
    });
  }

  runR1() {
    this.r1Output = null;
    this.startLoading('r1');
    this.api.runR1().subscribe({
      next: (res: RunR1Response) => {
        this.r1Output = res.output;
        this.stopLoading();
      },
      error: (err: any) => {
        console.error(err);
        this.r1Output = 'Error al ejecutar r1';
        this.stopLoading();
      }
    });
  }

  runR3() {
    this.error = null;
    if (!this.r3SelectedCategory) {
      this.error = 'Selecciona una categoría existente para ejecutar r3.';
      return;
    }
    this.r3Response = null;
    this.startLoading('r3');
    // OpenAPI accepts seed_categories as string or array; send single category string
    const body = { seed_categories: this.r3SelectedCategory } as any;
    this.api.runR3(body).subscribe({
      next: (res: RunR3Response) => {
        this.r3Response = res;
        this.stopLoading();
      },
      error: (err: any) => {
        console.error(err);
        this.error = 'Error al ejecutar r3';
        this.stopLoading();
      }
    });
  }

  uploadSeeds() {
    this.error = null;
    const raw = this.seedsText || '';
    const seeds = raw
      .split(/[,\n]/)
      .map(s => s.trim())
      .filter(Boolean);
    if (!seeds.length) {
      this.error = 'Introduce al menos una palabra semilla.';
      return;
    }
    const body: any = { seeds };
    // set category (either existing or newly created)
    if (this.seedsCategory === '__new' && this.newCategoryName && this.newCategoryName.trim()) {
      body.category = this.newCategoryName.trim();
    } else if (this.seedsCategory) {
      body.category = this.seedsCategory;
    }
    this.startLoading('guardado de semillas');
    this.api.uploadSeeds(body).subscribe({
      next: (res: SeedsUploadResponse) => {
        this.seedsResponse = res;
        // refresh categories so the newly created category (if any) appears
        this.api.getSeedCategories().subscribe({
          next: (cats: string[]) => {
            this.seedCategories = cats || [];
            // if we created/used a category, select it for editing and for r3
            if (body.category) {
              this.seedsCategory = body.category;
              this.r3SelectedCategory = body.category;
            }
            this.stopLoading();
            // close modal when created
            this.showCreateCategoryModal = false;
          },
          error: () => {
            this.stopLoading();
          }
        });
      },
      error: (err: any) => {
        console.error(err);
        this.error = 'Error al enviar semillas.';
        this.stopLoading();
      }
    });
  }
}
