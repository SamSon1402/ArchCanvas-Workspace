import { Injectable, NgZone, inject, signal } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import type {
  CanvasOp,
  ClientToServerEvents,
  Collaborator,
  CursorUpdate,
  Position,
  ServerToClientEvents,
} from '@archcanvas/shared';
import { WS_NAMESPACE } from '@archcanvas/shared';

type CollabSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * Typed socket.io client. The store subscribes to `onRemoteOp` to fold other
 * people's edits into local state; presence and cursors are exposed as signals
 * the canvas renders directly. All socket callbacks are re-entered into Angular's
 * zone so signal writes trigger change detection.
 */
@Injectable({ providedIn: 'root' })
export class CollaborationService {
  private readonly zone = inject(NgZone);
  private socket?: CollabSocket;
  private boardId = '';

  readonly collaborators = signal<Collaborator[]>([]);
  readonly cursors = signal<Record<string, Position>>({});

  private remoteOpHandler: (op: CanvasOp) => void = () => {};

  connect(boardId: string, name: string, onRemoteOp: (op: CanvasOp) => void): void {
    this.boardId = boardId;
    this.remoteOpHandler = onRemoteOp;
    this.socket = io(WS_NAMESPACE, { transports: ['websocket'] });

    this.socket.on('presence', (list) => this.zone.run(() => this.collaborators.set(list)));
    this.socket.on('cursor', (u: CursorUpdate) =>
      this.zone.run(() => this.cursors.update((c) => ({ ...c, [u.collaboratorId]: u.position }))),
    );
    this.socket.on('remoteOp', (op) => this.zone.run(() => this.remoteOpHandler(op)));

    this.socket.emit('joinBoard', { boardId, name });
  }

  broadcast(op: CanvasOp): void {
    this.socket?.emit('applyOp', { boardId: this.boardId, op });
  }

  moveCursor(position: Position): void {
    this.socket?.emit('moveCursor', { boardId: this.boardId, position });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.emit('leaveBoard', { boardId: this.boardId });
      this.socket.disconnect();
    }
  }
}
