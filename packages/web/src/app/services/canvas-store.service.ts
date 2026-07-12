import { Injectable, computed, inject, signal } from '@angular/core';
import { Subject, debounceTime, switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type {
  CanvasOp,
  Edge,
  Graph,
  Node,
  NodeStatus,
  Position,
  ValidationResult,
} from '@archcanvas/shared';
import { ValidationApi } from './validation.api';
import { CollaborationService } from './collaboration.service';

/**
 * The single source of truth for the canvas.
 *
 * Every edit goes through `apply(op, { local })`:
 *  - it mutates the signal state,
 *  - if the edit is local it's broadcast to collaborators,
 *  - and it schedules a (debounced) re-validation.
 * Remote ops from other users are applied with `local: false`, so they update the
 * board and re-validate but are never echoed back — no feedback loop.
 */
@Injectable({ providedIn: 'root' })
export class CanvasStore {
  private readonly api = inject(ValidationApi);
  private readonly collab = inject(CollaborationService);

  readonly nodes = signal<Node[]>([]);
  readonly edges = signal<Edge[]>([]);
  readonly result = signal<ValidationResult | null>(null);

  readonly score = computed(() => this.result()?.score ?? 100);
  readonly statusOf = (nodeId: string): NodeStatus =>
    this.result()?.nodeStatus[nodeId] ?? 'ok';

  private readonly revalidate$ = new Subject<Graph>();

  constructor() {
    // Debounce keeps us from validating on every pixel of a drag; switchMap
    // cancels an in-flight request when a newer graph supersedes it.
    this.revalidate$
      .pipe(
        debounceTime(200),
        switchMap((graph) => this.api.validate(graph)),
        takeUntilDestroyed(),
      )
      .subscribe((result) => this.result.set(result));
  }

  // ── public edit API ──────────────────────────────────────────────
  addNode(node: Node): void {
    this.apply({ type: 'addNode', node }, true);
  }
  moveNode(nodeId: string, position: Position, broadcast = true): void {
    this.apply({ type: 'moveNode', nodeId, position }, broadcast);
  }
  removeNode(nodeId: string): void {
    this.apply({ type: 'removeNode', nodeId }, true);
  }
  connect(edge: Edge): void {
    this.apply({ type: 'addEdge', edge }, true);
  }
  removeEdge(edgeId: string): void {
    this.apply({ type: 'removeEdge', edgeId }, true);
  }

  /** Entry point for ops arriving from other collaborators. */
  applyRemote(op: CanvasOp): void {
    this.apply(op, false);
  }

  // ── core reducer ─────────────────────────────────────────────────
  private apply(op: CanvasOp, local: boolean): void {
    switch (op.type) {
      case 'addNode':
        this.nodes.update((ns) => [...ns, op.node]);
        break;
      case 'moveNode':
        this.nodes.update((ns) => ns.map((n) => (n.id === op.nodeId ? { ...n, position: op.position } : n)));
        break;
      case 'removeNode':
        this.nodes.update((ns) => ns.filter((n) => n.id !== op.nodeId));
        this.edges.update((es) => es.filter((e) => e.from !== op.nodeId && e.to !== op.nodeId));
        break;
      case 'addEdge':
        this.edges.update((es) => [...es, op.edge]);
        break;
      case 'removeEdge':
        this.edges.update((es) => es.filter((e) => e.id !== op.edgeId));
        break;
    }

    if (local) this.collab.broadcast(op);
    // A pure move doesn't change topology, so it doesn't need re-validation.
    if (op.type !== 'moveNode') this.scheduleValidation();
  }

  private scheduleValidation(): void {
    this.revalidate$.next({ nodes: this.nodes(), edges: this.edges() });
  }
}
