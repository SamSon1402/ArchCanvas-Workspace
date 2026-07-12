import { Injectable } from '@nestjs/common';
import { Finding, Graph, ValidationResult, summarise } from '@archcanvas/shared';
import { GraphContext } from './graph-context';
import { GraphRule } from './graph-rule';
import { DEFAULT_RULES } from './rules';

@Injectable()
export class ValidationService {
  private readonly rules: GraphRule[] = DEFAULT_RULES;

  validate(graph: Graph): ValidationResult {
    const ctx = new GraphContext(graph); // reachability computed once, here
    const findings: Finding[] = this.rules.flatMap((rule) => rule.evaluate(graph, ctx));
    return summarise(
      graph.nodes.map((n) => n.id),
      findings,
    );
  }
}
