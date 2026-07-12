import {
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import {
  CanvasOp,
  ClientToServerEvents,
  Position,
  ServerToClientEvents,
  WS_NAMESPACE,
} from '@archcanvas/shared';
import { CollaborationService } from './collaboration.service';

type CollabSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

/**
 * Real-time collaboration over socket.io. Each board is a room; ops and cursors
 * are relayed to everyone else in the room, and presence is rebroadcast on every
 * join/leave. `socket.to(room)` excludes the sender, so a client never echoes its
 * own op back to itself.
 */
@WebSocketGateway({ namespace: WS_NAMESPACE, cors: { origin: process.env.WEB_ORIGIN ?? '*' } })
export class CollaborationGateway implements OnGatewayDisconnect {
  @WebSocketServer() private readonly server!: Server<ClientToServerEvents, ServerToClientEvents>;

  constructor(private readonly collab: CollaborationService) {}

  @SubscribeMessage('joinBoard')
  onJoin(socket: CollabSocket, payload: { boardId: string; name: string }): void {
    void socket.join(payload.boardId);
    this.collab.join(payload.boardId, socket.id, payload.name);
    this.broadcastPresence(payload.boardId);
  }

  @SubscribeMessage('leaveBoard')
  onLeave(socket: CollabSocket, payload: { boardId: string }): void {
    void socket.leave(payload.boardId);
    this.collab.leave(payload.boardId, socket.id);
    this.broadcastPresence(payload.boardId);
  }

  @SubscribeMessage('applyOp')
  onOp(socket: CollabSocket, payload: { boardId: string; op: CanvasOp }): void {
    // Relay to everyone else in the room (last-write-wins; see ops.ts).
    socket.to(payload.boardId).emit('remoteOp', payload.op);
  }

  @SubscribeMessage('moveCursor')
  onCursor(socket: CollabSocket, payload: { boardId: string; position: Position }): void {
    socket.to(payload.boardId).emit('cursor', { collaboratorId: socket.id, position: payload.position });
  }

  handleDisconnect(socket: CollabSocket): void {
    for (const boardId of this.collab.leaveAll(socket.id)) {
      this.broadcastPresence(boardId);
    }
  }

  private broadcastPresence(boardId: string): void {
    this.server.to(boardId).emit('presence', this.collab.list(boardId));
  }
}
