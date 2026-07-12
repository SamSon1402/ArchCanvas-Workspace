import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { NodeKind, type Edge, type Node, type Position } from '@archcanvas/shared';
import { CanvasStore } from '../services/canvas-store.service';
import { CollaborationService } from '../services/collaboration.service';
import { NodeComponent } from './node.component';

let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${seq++}`;

@Component({
  selector: 'ac-canvas',
  standalone: true,
  imports: [CommonModule, NodeComponent],
  templateUrl: './canvas.component.html',
  styleUrl: './canvas.component.scss',
})
export class CanvasComponent implements OnInit, OnDestroy {
  protected readonly store = inject(CanvasStore);
  protected readonly collab = inject(CollaborationService);

  private readonly surface = viewChild.required<ElementRef<HTMLDivElement>>('surface');

  protected readonly connecting = signal(false);
  private connectFrom: string | null = null;

  /** Edge geometry recomputed from node positions for the SVG layer. */
  protected readonly edgeLines = computed(() => {
    const centers = new Map(this.store.nodes().map((n) => [n.id, this.center(n)]));
    return this.store.edges().flatMap((e) => {
      const a = centers.get(e.from);
      const b = centers.get(e.to);
      if (!a || !b) return [];
      return [{ id: e.id, x1: a.x, y1: a.y, x2: b.x, y2: b.y, bad: this.store.statusOf(e.to) === 'bad' }];
    });
  });

  ngOnInit(): void {
    // A fixed board id keeps the demo single-room; in the app this comes from the route.
    this.collab.connect('demo-board', `User-${Math.floor(Math.random() * 90 + 10)}`, (op) =>
      this.store.applyRemote(op),
    );
    this.seed();
  }

  ngOnDestroy(): void {
    this.collab.disconnect();
  }

  // ── toolbar ──────────────────────────────────────────────────────
  add(kind: NodeKind): void {
    const node: Node = {
      id: uid('n'),
      kind,
      label: kind,
      position: { x: 80 + Math.random() * 360, y: 60 + Math.random() * 300 },
    };
    this.store.addNode(node);
  }

  toggleConnect(): void {
    this.connecting.update((c) => !c);
    this.connectFrom = null;
  }

  // ── node interactions ────────────────────────────────────────────
  onNodeSelect(node: Node): void {
    if (!this.connecting()) return;
    if (!this.connectFrom) {
      this.connectFrom = node.id;
    } else if (this.connectFrom !== node.id) {
      const edge: Edge = { id: uid('e'), from: this.connectFrom, to: node.id };
      this.store.connect(edge);
      this.connectFrom = null;
    }
  }

  remove(node: Node): void {
    this.store.removeNode(node.id);
  }

  // ── dragging ─────────────────────────────────────────────────────
  private drag?: { id: string; offset: Position };

  startDrag(node: Node, event: PointerEvent): void {
    if (this.connecting()) return;
    const p = this.toLocal(event);
    this.drag = { id: node.id, offset: { x: p.x - node.position.x, y: p.y - node.position.y } };
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
  }

  onPointerMove(event: PointerEvent): void {
    const p = this.toLocal(event);
    this.collab.moveCursor(p);
    if (!this.drag) return;
    // broadcast=false while dragging (high frequency); the final position is
    // synced on pointer up. Topology is unchanged so no re-validation fires.
    this.store.moveNode(this.drag.id, { x: p.x - this.drag.offset.x, y: p.y - this.drag.offset.y }, false);
  }

  endDrag(): void {
    if (this.drag) {
      const node = this.store.nodes().find((n) => n.id === this.drag!.id);
      if (node) this.store.moveNode(node.id, node.position, true); // single authoritative sync
      this.drag = undefined;
    }
  }

  // ── helpers ──────────────────────────────────────────────────────
  private center(n: Node): Position {
    return { x: n.position.x + 59, y: n.position.y + 34 };
  }

  private toLocal(event: PointerEvent): Position {
    const rect = this.surface().nativeElement.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private seed(): void {
    // A starter topology with a deliberate flaw (internet → bucket) so validation
    // always has something to show.
    const net: Node = { id: uid('n'), kind: NodeKind.Internet, label: 'internet', position: { x: 60, y: 60 } };
    const lb: Node = { id: uid('n'), kind: NodeKind.LoadBalancer, label: 'edge-lb', position: { x: 240, y: 70 } };
    const svc: Node = { id: uid('n'), kind: NodeKind.Service, label: 'api', position: { x: 420, y: 90 } };
    const db: Node = { id: uid('n'), kind: NodeKind.Database, label: 'core-db', position: { x: 600, y: 200 } };
    const bucket: Node = { id: uid('n'), kind: NodeKind.Bucket, label: 'assets', position: { x: 380, y: 320 } };
    [net, lb, svc, db, bucket].forEach((n) => this.store.addNode(n));
    this.store.connect({ id: uid('e'), from: net.id, to: lb.id });
    this.store.connect({ id: uid('e'), from: lb.id, to: svc.id });
    this.store.connect({ id: uid('e'), from: svc.id, to: db.id });
    this.store.connect({ id: uid('e'), from: net.id, to: bucket.id }); // the flaw
  }

  protected readonly NodeKind = NodeKind;
}
