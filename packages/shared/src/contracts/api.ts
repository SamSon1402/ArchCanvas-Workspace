import { Graph } from '../domain/graph';
import { ValidationResult } from '../domain/finding';

/** POST /validate — stateless: validate a graph without persisting it. */
export interface ValidateRequest {
  graph: Graph;
}
export type ValidateResponse = ValidationResult;

/** A persisted board. */
export interface Board {
  id: string;
  name: string;
  graph: Graph;
  updatedAt: string;
}

/** POST /boards */
export interface CreateBoardRequest {
  name: string;
  graph: Graph;
}
