import { Module } from '@nestjs/common';
import { ValidationModule } from './validation/validation.module';
import { BoardsModule } from './boards/boards.module';
import { CollaborationModule } from './collaboration/collaboration.module';

@Module({
  imports: [ValidationModule, BoardsModule, CollaborationModule],
})
export class AppModule {}
