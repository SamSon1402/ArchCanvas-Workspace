import { CanvasOp } from '../collab/ops';
import { Collaborator, CursorUpdate } from '../collab/presence';
import { Position } from '../domain/graph';

/**
 * Typed socket.io event maps. Sharing these between the gateway and the Angular
 * client means an event-name typo or a payload-shape mismatch is a compile
 * error on both ends rather than a silent runtime no-op.
 */

export interface ClientToServerEvents {
  joinBoard: (payload: { boardId: string; name: string }) => void;
  leaveBoard: (payload: { boardId: string }) => void;
  applyOp: (payload: { boardId: string; op: CanvasOp }) => void;
  moveCursor: (payload: { boardId: string; position: Position }) => void;
}

export interface ServerToClientEvents {
  /** Full presence list, re-sent whenever someone joins or leaves. */
  presence: (collaborators: Collaborator[]) => void;
  /** An op made by another collaborator, to apply locally. */
  remoteOp: (op: CanvasOp) => void;
  cursor: (update: CursorUpdate) => void;
}

export const WS_NAMESPACE = '/collab';
