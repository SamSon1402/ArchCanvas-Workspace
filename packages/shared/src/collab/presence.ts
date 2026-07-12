import { Position } from '../domain/graph';

export interface Collaborator {
  /** Stable per-connection id (the socket id in this implementation). */
  id: string;
  name: string;
  /** Assigned on join; drives their cursor + avatar colour in the UI. */
  color: string;
}

export interface CursorUpdate {
  collaboratorId: string;
  position: Position;
}
