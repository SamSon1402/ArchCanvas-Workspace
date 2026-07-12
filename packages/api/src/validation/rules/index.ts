import {
  DATA_KINDS,
  Finding,
  Graph,
  NodeKind,
  Severity,
} from '@archcanvas/shared';
import { GraphContext } from '../graph-context';
import { GraphRule } from '../graph-rule';

/**
 * Any data store (database / bucket / cache) that traffic can reach from the
 * internet is exposed. This is the highest-value check in the product — it's the
 * shape of most real breaches.
 */
export class DataStoreReachableFromInternetRule implements GraphRule {
  readonly id = 'AC-NET-001';

  evaluate(graph: Graph, ctx: GraphContext): Finding[] {
    return graph.nodes
      .filter((n) => DATA_KINDS.has(n.kind) && ctx.reachableFromInternet.has(n.id))
      .map((n) => ({
        ruleId: this.id,
        nodeId: n.id,
        severity: Severity.High,
        title: `${label(n.kind)} reachable from the internet`,
        detail: `There is a path from an internet node to "${n.label}". Data stores must sit behind a service tier in a private subnet.`,
      }));
  }
}

/** A service exposed directly to the internet with no load balancer / WAF in front. */
export class ServiceDirectlyExposedRule implements GraphRule {
  readonly id = 'AC-NET-002';

  evaluate(graph: Graph, ctx: GraphContext): Finding[] {
    const findings: Finding[] = [];
    for (const service of ctx.nodesOfKind(NodeKind.Service)) {
      const inbound = ctx.inboundKinds(service.id);
      if (inbound.includes(NodeKind.Internet)) {
        findings.push({
          ruleId: this.id,
          nodeId: service.id,
          severity: Severity.Medium,
          title: 'Service is directly internet-facing',
          detail: `"${service.label}" receives traffic straight from the internet. Put a load balancer (with TLS termination and WAF) in front of it.`,
        });
      }
    }
    return findings;
  }
}

/** A database with no service in front of it is either isolated or mis-wired. */
export class OrphanedDatabaseRule implements GraphRule {
  readonly id = 'AC-TOP-001';

  evaluate(_graph: Graph, ctx: GraphContext): Finding[] {
    return ctx.nodesOfKind(NodeKind.Database)
      .filter((db) => !ctx.inboundKinds(db.id).includes(NodeKind.Service))
      .map((db) => ({
        ruleId: this.id,
        nodeId: db.id,
        severity: Severity.Low,
        title: 'Database has no service tier',
        detail: `"${db.label}" has no inbound service connection — nothing legitimate can reach it, or it's wired incorrectly.`,
      }));
  }
}

/** Internet present and a service reachable, but no load balancer anywhere. */
export class MissingEdgeLoadBalancerRule implements GraphRule {
  readonly id = 'AC-TOP-002';

  evaluate(graph: Graph, ctx: GraphContext): Finding[] {
    const hasInternet = ctx.nodesOfKind(NodeKind.Internet).length > 0;
    const hasService = ctx.nodesOfKind(NodeKind.Service).length > 0;
    const hasLb = ctx.nodesOfKind(NodeKind.LoadBalancer).length > 0;
    if (hasInternet && hasService && !hasLb) {
      const internet = ctx.nodesOfKind(NodeKind.Internet)[0];
      return [
        {
          ruleId: this.id,
          nodeId: internet.id,
          severity: Severity.Medium,
          title: 'No load balancer at the edge',
          detail: 'Add a load balancer to terminate TLS and shield services from direct exposure.',
        },
      ];
    }
    return [];
  }
}

function label(kind: NodeKind): string {
  return { database: 'Database', bucket: 'Bucket', cache: 'Cache' }[kind as string] ?? 'Resource';
}

export const DEFAULT_RULES: GraphRule[] = [
  new DataStoreReachableFromInternetRule(),
  new ServiceDirectlyExposedRule(),
  new OrphanedDatabaseRule(),
  new MissingEdgeLoadBalancerRule(),
];
