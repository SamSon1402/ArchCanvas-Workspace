import { Graph, NodeKind } from '@archcanvas/shared';
import { GraphContext } from '../src/validation/graph-context';

const node = (id: string, kind: NodeKind) => ({ id, kind, label: id, position: { x: 0, y: 0 } });
const edge = (from: string, to: string) => ({ id: `${from}-${to}`, from, to });

describe('GraphContext reachability', () => {
  it('follows edge direction from internet through the graph', () => {
    const graph: Graph = {
      nodes: [
        node('net', NodeKind.Internet),
        node('lb', NodeKind.LoadBalancer),
        node('svc', NodeKind.Service),
        node('db', NodeKind.Database),
      ],
      edges: [edge('net', 'lb'), edge('lb', 'svc'), edge('svc', 'db')],
    };
    const ctx = new GraphContext(graph);
    expect([...ctx.reachableFromInternet].sort()).toEqual(['db', 'lb', 'svc']);
  });

  it('does not traverse edges backwards', () => {
    const graph: Graph = {
      nodes: [node('net', NodeKind.Internet), node('db', NodeKind.Database)],
      edges: [edge('db', 'net')], // db → net, NOT net → db
    };
    const ctx = new GraphContext(graph);
    expect(ctx.reachableFromInternet.has('db')).toBe(false);
  });

  it('terminates on cycles', () => {
    const graph: Graph = {
      nodes: [node('net', NodeKind.Internet), node('a', NodeKind.Service), node('b', NodeKind.Service)],
      edges: [edge('net', 'a'), edge('a', 'b'), edge('b', 'a')],
    };
    const ctx = new GraphContext(graph);
    expect([...ctx.reachableFromInternet].sort()).toEqual(['a', 'b']);
  });

  it('reports inbound kinds of a node', () => {
    const graph: Graph = {
      nodes: [node('svc', NodeKind.Service), node('db', NodeKind.Database)],
      edges: [edge('svc', 'db')],
    };
    const ctx = new GraphContext(graph);
    expect(ctx.inboundKinds('db')).toEqual([NodeKind.Service]);
  });
});
