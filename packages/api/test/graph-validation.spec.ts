import { Graph, NodeKind, Severity } from '@archcanvas/shared';
import { ValidationService } from '../src/validation/validation.service';

const node = (id: string, kind: NodeKind) => ({ id, kind, label: id, position: { x: 0, y: 0 } });
const edge = (from: string, to: string) => ({ id: `${from}-${to}`, from, to });

describe('ValidationService', () => {
  const service = new ValidationService();

  it('flags a database reachable from the internet as high severity', () => {
    const graph: Graph = {
      nodes: [node('net', NodeKind.Internet), node('db', NodeKind.Database)],
      edges: [edge('net', 'db')],
    };
    const result = service.validate(graph);

    const finding = result.findings.find((f) => f.ruleId === 'AC-NET-001');
    expect(finding).toBeDefined();
    expect(finding!.severity).toBe(Severity.High);
    expect(result.nodeStatus['db']).toBe('bad');
  });

  it('passes a well-formed internet → lb → service → db topology', () => {
    const graph: Graph = {
      nodes: [
        node('net', NodeKind.Internet),
        node('lb', NodeKind.LoadBalancer),
        node('svc', NodeKind.Service),
        node('db', NodeKind.Database),
      ],
      edges: [edge('net', 'lb'), edge('lb', 'svc'), edge('svc', 'db')],
    };
    const result = service.validate(graph);

    // db is reachable from the internet transitively — that's still exposure.
    // A correct design keeps the db off any internet-reachable path.
    expect(result.findings.some((f) => f.ruleId === 'AC-NET-001')).toBe(true);
  });

  it('scores a clean, internet-free internal design at 100', () => {
    const graph: Graph = {
      nodes: [node('svc', NodeKind.Service), node('db', NodeKind.Database)],
      edges: [edge('svc', 'db')],
    };
    const result = service.validate(graph);
    expect(result.findings).toHaveLength(0);
    expect(result.score).toBe(100);
  });

  it('gives every node a status entry', () => {
    const graph: Graph = {
      nodes: [node('a', NodeKind.Service), node('b', NodeKind.Cache)],
      edges: [edge('a', 'b')],
    };
    const result = service.validate(graph);
    expect(Object.keys(result.nodeStatus).sort()).toEqual(['a', 'b']);
  });
});
