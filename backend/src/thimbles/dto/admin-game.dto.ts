// dto/admin-game.dto.ts
import { IsNumber, IsBoolean, IsString, IsOptional, Min, Max } from 'class-validator';

export class AdminGameSettingsDto {
  @IsNumber()
  @Min(0.01)
  minBet: number;

  @IsNumber()
  @Min(1)
  maxBet: number;

  @IsNumber()
  @Min(1)
  winMultiplier: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  houseEdge: number; // Percentage (0-100)

  @IsBoolean()
  isActive: boolean;
}

export class AdminManipulateGameDto {
  @IsString()
  userId: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(3)
  forcedWinningCup: number | null; // 1, 2, 3, or null to remove manipulation
}