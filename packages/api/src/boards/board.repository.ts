import { Injectable } from '@nestjs/common';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { Board } from '@archcanvas/shared';

export const BOARD_REPOSITORY = Symbol('BOARD_REPOSITORY');

export interface BoardRepository {
  save(board: Board): Promise<Board>;
  findById(id: string): Promise<Board | null>;
}

/**
 * Boards are documents keyed by id — the whole graph is one nested value, which
 * is exactly the access pattern (load a board, save a board) DynamoDB is best at.
 */
@Injectable()
export class DynamoBoardRepository implements BoardRepository {
  private readonly table = process.env.BOARDS_TABLE ?? 'archcanvas-boards';
  private readonly doc = DynamoDBDocumentClient.from(
    new DynamoDBClient({ endpoint: process.env.DYNAMO_ENDPOINT }),
    { marshallOptions: { removeUndefinedValues: true } },
  );

  async save(board: Board): Promise<Board> {
    const record = { ...board, updatedAt: new Date().toISOString() };
    await this.doc.send(new PutCommand({ TableName: this.table, Item: { pk: `BOARD#${record.id}`, ...record } }));
    return record;
  }

  async findById(id: string): Promise<Board | null> {
    const res = await this.doc.send(new GetCommand({ TableName: this.table, Key: { pk: `BOARD#${id}` } }));
    if (!res.Item) return null;
    const { pk, ...board } = res.Item;
    return board as Board;
  }
}
