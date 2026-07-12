import { Injectable } from '@nestjs/common';
import { Collaborator } from '@archcanvas/shared';

interface Room {
  collaborators: Map<string, Collaborator>; // socketId → collaborator
}

const PALETTE = ['#818cf8', '#4ade9e', '#f0b542', '#f4726b', '#38bdf8', '#c084fc'];

/**
 * Holds live room state (who's in each board). Kept in-memory and deliberately
 * behind a small API so it can move to Redis for multi-instance fan-out without
 * the gateway changing — the gateway only ever calls join/leave/list.
 */
@Injectable()
export class CollaborationService {
  private readonly rooms = new Map<string, Room>();

  join(boardId: string, socketId: string, name: string): Collaborator {
    const room = this.rooms.get(boardId) ?? { collaborators: new Map() };
    const collaborator: Collaborator = {
      id: socketId,
      name,
      color: PALETTE[room.collaborators.size % PALETTE.length],
    };
    room.collaborators.set(socketId, collaborator);
    this.rooms.set(boardId, room);
    return collaborator;
  }

  /** Removes a socket from a specific board (explicit leave). */
  leave(boardId: string, socketId: string): void {
    this.rooms.get(boardId)?.collaborators.delete(socketId);
  }

  /** Removes a socket from every board it was in (disconnect). Returns those boards. */
  leaveAll(socketId: string): string[] {
    const affected: string[] = [];
    for (const [boardId, room] of this.rooms) {
      if (room.collaborators.delete(socketId)) affected.push(boardId);
    }
    return affected;
  }

  list(boardId: string): Collaborator[] {
    return [...(this.rooms.get(boardId)?.collaborators.values() ?? [])];
  }
}
