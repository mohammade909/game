import { User } from 'src/users/entities/user.entity';
import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';


export enum GameResult {
  WIN = 'win',
  LOSS = 'loss',
}

@Entity('thimbles')
export class GameThimbles {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'user_id' })
  userId: string;

  @Column('decimal', { precision: 10, scale: 2, name: 'bet_amount' })
  betAmount: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0, name: 'win_amount' })
  winAmount: number;

  @Column('int', { name: 'selected_cup', nullable: true })
  selectedCup: number;

  @Column('int', { name: 'winning_cup' })
  winningCup: number;

  @Column({
    type: 'enum',
    enum: GameResult,
  })
  result: GameResult;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // @ManyToOne(() => User, user => user.gameSessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}