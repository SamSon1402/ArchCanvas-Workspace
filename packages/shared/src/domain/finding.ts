export enum Severity {
  High = 'high',
  Medium = 'medium',
  Low = 'low',
}

/** A finding is always attributed to the node the UI should highlight. */
export interface Finding {
  ruleId: string;
  nodeId: string;
  severity: Severity;
  title: string;
  detail: string;
}

/** Drives the coloured ring the canvas draws on each node. */
export type NodeStatus = 'ok' | 'warn' | 'bad';

export interface ValidationResult {
  findings: Finding[];
  score: number; // 0–100
  nodeStatus: Record<string, NodeStatus>;
}

const WEIGHT: Record<Severity, number> = {
  [Severity.High]: 22,
  [Severity.Medium]: 10,
  [Severity.Low]: 4,
};

const STATUS_RANK: Record<NodeStatus, number> = { ok: 0, warn: 1, bad: 2 };
const SEVERITY_STATUS: Record<Severity, NodeStatus> = {
  [Severity.High]: 'bad',
  [Severity.Medium]: 'warn',
  [Severity.Low]: 'warn',
};

/**
 * Fold findings into a score and a per-node status map. Shared so the frontend
 * never re-implements (and drifts from) the backend's notion of severity.
 * Every node id passed in starts 'ok' and is downgraded by its worst finding.
 */
export function summarise(allNodeIds: string[], findings: Finding[]): ValidationResult {
  const nodeStatus: Record<string, NodeStatus> = Object.fromEntries(
    allNodeIds.map((id) => [id, 'ok' as NodeStatus]),
  );

  let penalty = 0;
  for (const f of findings) {
    penalty += WEIGHT[f.severity];
    const next = SEVERITY_STATUS[f.severity];
    if (STATUS_RANK[next] > STATUS_RANK[nodeStatus[f.nodeId] ?? 'ok']) {
      nodeStatus[f.nodeId] = next;
    }
  }

  return { findings, score: Math.max(0, 100 - penalty), nodeStatus };
}
