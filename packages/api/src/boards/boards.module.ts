import {
  Body,
  Controller,
  Get,
  Inject,
  Module,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  Board,
  CreateBoardRequest,
  ValidateResponse,
} from '@archcanvas/shared';
import {
  BOARD_REPOSITORY,
  BoardRepository,
  DynamoBoardRepository,
} from './board.repository';
import { ValidationModule } from '../validation/validation.module';
import { ValidationService } from '../validation/validation.service';

@Controller('boards')
class BoardsController {
  constructor(
    @Inject(BOARD_REPOSITORY) private readonly repo: BoardRepository,
    private readonly validation: ValidationService,
  ) {}

  @Post()
  create(@Body() body: CreateBoardRequest): Promise<Board> {
    return this.repo.save({ id: randomUUID(), name: body.name, graph: body.graph, updatedAt: '' });
  }

  @Get(':id')
  async get(@Param('id') id: string): Promise<Board> {
    const board = await this.repo.findById(id);
    if (!board) throw new NotFoundException(`Board ${id} not found`);
    return board;
  }

  @Post(':id/validate')
  async validate(@Param('id') id: string): Promise<ValidateResponse> {
    const board = await this.repo.findById(id);
    if (!board) throw new NotFoundException(`Board ${id} not found`);
    return this.validation.validate(board.graph);
  }
}

@Module({
  imports: [ValidationModule],
  controllers: [BoardsController],
  providers: [{ provide: BOARD_REPOSITORY, useClass: DynamoBoardRepository }],
})
export class BoardsModule {}
