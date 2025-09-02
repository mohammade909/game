import { IsString, IsNumber, IsOptional, IsEnum, Min, Max } from 'class-validator';
import { GameResult } from '../entities/thimbles.entity';

export class CreateThimblesDto {
  @IsString()
  userId: string;

  @IsNumber()
  @Min(0.01)
  betAmount: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  winAmount?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(3)
  selectedCup?: number;

  @IsNumber()
  @Min(1)
  @Max(3)
  winningCup: number;

  @IsEnum(GameResult)
  result: GameResult;
}
