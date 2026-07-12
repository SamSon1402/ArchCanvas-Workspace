import { Graph, Node, NodeKind } from '@archcanvas/shared';

/**
 * Precomputed views over a graph, built once per validation run and shared by
 * every rule. Computing reachability once (rather than per-rule) keeps the whole
 * pass linear in the size of the graph even as the rule set grows.
 */
export class GraphContext {
  readonly byId: Map<string, Node>;
  readonly adjacency: Map<string, string[]>;
  readonly reverseAdjacency: Map<string, string[]>;
  /** Node ids reachable by following edges out of any Internet node. */
  readonly reachableFromInternet: Set<string>;

  constructor(private readonly graph: Graph) {
    this.byId = new Map(graph.nodes.map((n) => [n.id, n]));
    this.adjacency = new Map(graph.nodes.map((n) => [n.id, []]));
    this.reverseAdjacency = new Map(graph.nodes.map((n) => [n.id, []]));

    for (const edge of graph.edges) {
      this.adjacency.get(edge.from)?.push(edge.to);
      this.reverseAdjacency.get(edge.to)?.push(edge.from);
    }

    const internetIds = graph.nodes
      .filter((n) => n.kind === NodeKind.Internet)
      .map((n) => n.id);
    this.reachableFromInternet = this.bfs(internetIds);
  }

  nodesOfKind(kind: NodeKind): Node[] {
    return this.graph.nodes.filter((n) => n.kind === kind);
  }

  inboundKinds(nodeId: string): NodeKind[] {
    return (this.reverseAdjacency.get(nodeId) ?? [])
      .map((id) => this.byId.get(id)?.kind)
      .filter((k): k is NodeKind => k !== undefined);
  }

  /** Standard iterative BFS from a set of seeds over the forward adjacency. */
  private bfs(seeds: string[]): Set<string> {
    const visited = new Set<string>();
    const queue = [...seeds];
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const next of this.adjacency.get(current) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    return visited;
  }
}
