import { Edge, Node, Position } from '../domain/graph';

/**
 * The atomic edits made on the canvas. Every local change is expressed as a
 * CanvasOp so the same value can (a) mutate local state, (b) be broadcast to
 * collaborators, and (c) be persisted as a board revision — one shape, three uses.
 *
 * Conflict resolution is intentionally last-write-wins: for an architecture
 * canvas (coarse-grained, low edit frequency) LWW is the right amount of
 * machinery. Full OT/CRDT would be over-engineering here, and we note where it
 * would go if edit granularity ever demanded it.
 */
export type CanvasOp =
  | { type: 'addNode'; node: Node }
  | { type: 'moveNode'; nodeId: string; position: Position }
  | { type: 'removeNode'; nodeId: string }
  | { type: 'addEdge'; edge: Edge }
  | { type: 'removeEdge'; edgeId: string };

export type CanvasOpType = CanvasOp['type'];
