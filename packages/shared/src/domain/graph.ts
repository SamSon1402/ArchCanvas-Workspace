/**
 * The architecture graph. This is what the canvas edits and what the validator
 * analyses. Kept as plain, serialisable data so it round-trips cleanly over the
 * REST API, the WebSocket ops channel, and the document store.
 */

export enum NodeKind {
  Internet = 'internet',
  LoadBalancer = 'loadBalancer',
  Service = 'service',
  Database = 'database',
  Bucket = 'bucket',
  Cache = 'cache',
}

export interface Position {
  x: number;
  y: number;
}

export interface Node {
  id: string;
  kind: NodeKind;
  label: string;
  position: Position;
}

/** Directed connection: traffic flows from → to. Direction drives reachability. */
export interface Edge {
  id: string;
  from: string;
  to: string;
}

export interface Graph {
  nodes: Node[];
  edges: Edge[];
}

export const EXTERNAL_KINDS: ReadonlySet<NodeKind> = new Set([NodeKind.Internet]);
export const DATA_KINDS: ReadonlySet<NodeKind> = new Set([
  NodeKind.Database,
  NodeKind.Bucket,
  NodeKind.Cache,
]);
