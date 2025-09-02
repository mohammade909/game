// entities/game-settings.entity.ts
import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('game_settings')
export class GameSettings {
  @PrimaryColumn()
  id: number; // Always 1 for singleton settings

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 1 })
  minBet: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 1000 })
  maxBet: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 2 })
  winMultiplier: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 5 })
  houseEdge: number; // Percentage

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}