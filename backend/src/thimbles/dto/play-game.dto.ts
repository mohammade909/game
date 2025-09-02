import { IsNumber, Min, Max } from 'class-validator';

export class PlayGameDto {
  @IsNumber()
  @Min(0.01)
  betAmount: number;

  @IsNumber()
  @Min(1)
  @Max(3)
  selectedCup: number;
}