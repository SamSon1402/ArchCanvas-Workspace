import { Finding, Graph } from '@archcanvas/shared';
import { GraphContext } from './graph-context';

/**
 * A topology rule. Unlike per-resource config checks, these reason about the
 * *shape* of the architecture — what can reach what. They read the precomputed
 * GraphContext rather than recomputing reachability themselves.
 */
export interface GraphRule {
  readonly id: string;
  evaluate(graph: Graph, ctx: GraphContext): Finding[];
}
