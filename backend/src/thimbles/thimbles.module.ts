import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThimblesService } from './thimbles.service';
import { ThimblesController } from './thimbles.controller';
import { GameThimbles } from './entities/thimbles.entity';
import { UsersModule } from '../users/users.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { GameSettings } from './entities/game-settings.entity';

@Module({
  imports: [TypeOrmModule.forFeature([GameThimbles, GameSettings]), UsersModule, TransactionsModule],
  controllers: [ThimblesController],
  providers: [ThimblesService],
  exports: [ThimblesService],
})
export class ThimblesModule {}