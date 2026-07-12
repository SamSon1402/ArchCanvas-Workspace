import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { Graph, ValidationResult } from '@archcanvas/shared';

/** Stateless validation call — posts the current graph, gets findings back. */
@Injectable({ providedIn: 'root' })
export class ValidationApi {
  private readonly http = inject(HttpClient);

  validate(graph: Graph): Observable<ValidationResult> {
    return this.http.post<ValidationResult>('/api/validate', { graph });
  }
}
