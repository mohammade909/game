import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GameThimbles, GameResult } from './entities/thimbles.entity';
import { GameSettings } from './entities/game-settings.entity';
import { PlayGameDto } from './dto/play-game.dto';
import { AdminGameSettingsDto, AdminManipulateGameDto } from './dto/admin-game.dto';
import { TransactionType } from '../transactions/entities/transaction.entity';
import { TransactionsService } from 'src/transactions/transactions.service';
import { UsersService } from 'src/users/users.service';

@Injectable()
export class ThimblesService {
  private gameManipulation: Map<string, number> = new Map(); // userId -> forcedWinningCup

  constructor(
    @InjectRepository(GameThimbles)
    private gameSessionRepository: Repository<GameThimbles>,
    @InjectRepository(GameSettings)
    private gameSettingsRepository: Repository<GameSettings>,
    private userService: UsersService,
    private transactionService: TransactionsService,
  ) {}

  async playGame(userId: string, playGameDto: PlayGameDto): Promise<GameThimbles> {
    const { betAmount, selectedCup } = playGameDto;
    const user = await this.userService.findOne(userId);
    const settings = await this.getGameSettings();

    // Check if user has sufficient funds
    if (user && user.wallet < betAmount) {
      throw new BadRequestException('Insufficient funds');
    }

    // Check bet limits
    if (betAmount < settings.minBet || betAmount > settings.maxBet) {
      throw new BadRequestException(
        `Bet amount must be between ${settings.minBet} and ${settings.maxBet}`
      );
    }

    // Check if admin has manipulated this user's game
    let winningCup: number;
    if (this.gameManipulation.has(userId)) {
      winningCup = this.gameManipulation.get(userId)||1;
      this.gameManipulation.delete(userId); // Remove after use
    } else {
      // Apply house edge logic
      const random = Math.random();
      if (random < settings.houseEdge / 100) {
        // House wins - ensure user loses
        const lossingCups = [1, 2, 3].filter(cup => cup !== selectedCup);
        winningCup = lossingCups[Math.floor(Math.random() * lossingCups.length)];
      } else {
        // Normal random generation
        winningCup = Math.floor(Math.random() * 3) + 1;
      }
    }

    const isWin = selectedCup === winningCup;
    const winAmount = isWin ? betAmount * settings.winMultiplier : 0;

    await this.transactionService.create({
        userId,
        amount: betAmount,
        type: TransactionType.BET,
        description: `Bet `,
      });
    if (isWin) {
      await this.transactionService.create({
        userId,
        amount: winAmount,
        type: TransactionType.WIN,
        description: `Thimbles game win - Cup ${winningCup}`,
      });
    }

    // Create game session record
    const gameSession = this.gameSessionRepository.create({
      userId,
      betAmount,
      winAmount,
      selectedCup,
      winningCup,
      result: isWin ? GameResult.WIN : GameResult.LOSS,
    });

    return this.gameSessionRepository.save(gameSession);
  }

  async findUserGameHistory(userId: string): Promise<GameThimbles[]> {
    return this.gameSessionRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50, // Limit to last 50 games
    });
  }

  async findGameStats(userId: string): Promise<any> {
    const games = await this.gameSessionRepository.find({ where: { userId } });

    const totalGames = games.length;
    const wins = games.filter(game => game.result === GameResult.WIN).length;
    const losses = totalGames - wins;
    const totalBet = games.reduce((sum, game) => sum + Number(game.betAmount), 0);
    const totalWon = games.reduce((sum, game) => sum + Number(game.winAmount), 0);
    const netProfit = totalWon - totalBet;

    return {
      totalGames,
      wins,
      losses,
      winRate: totalGames > 0 ? ((wins / totalGames) * 100).toFixed(2) : 0,
      totalBet: totalBet.toFixed(2),
      totalWon: totalWon.toFixed(2),
      netProfit: netProfit.toFixed(2),
    };
  }
  // Admin Methods
  async updateGameSettings(settingsDto: AdminGameSettingsDto): Promise<GameSettings> {
    let settings = await this.gameSettingsRepository.findOne({ where: { id: 1 } });
    
    if (!settings) {
      settings = this.gameSettingsRepository.create({
        id: 1,
        ...settingsDto,
      });
    } else {
      Object.assign(settings, settingsDto);
    }

    return this.gameSettingsRepository.save(settings);
  }

  async getGameSettings(): Promise<GameSettings> {
    let settings = await this.gameSettingsRepository.findOne({ where: { id: 1 } });
    
    if (!settings) {
      // Create default settings
      settings = this.gameSettingsRepository.create({
        id: 1,
        minBet: 1,
        maxBet: 1000,
        winMultiplier: 2,
        houseEdge: 5, // 5% house edge
        isActive: true,
      });
      await this.gameSettingsRepository.save(settings);
    }

    return settings;
  }

  async setGameManipulation(manipulateDto: AdminManipulateGameDto): Promise<{ message: string }> {
    const { userId, forcedWinningCup } = manipulateDto;
    
    if (forcedWinningCup !== null) {
      this.gameManipulation.set(userId, forcedWinningCup);
      return { 
        message: `Next game for user ${userId} will have winning cup ${forcedWinningCup}` 
      };
    } else {
      this.gameManipulation.delete(userId);
      return { 
        message: `Removed manipulation for user ${userId}` 
      };
    }
  }

  async getAllGameStats(): Promise<any> {
    const games = await this.gameSessionRepository.find();
    
    const totalGames = games.length;
    const wins = games.filter(game => game.result === GameResult.WIN).length;
    const losses = totalGames - wins;
    const totalBet = games.reduce((sum, game) => sum + Number(game.betAmount), 0);
    const totalWon = games.reduce((sum, game) => sum + Number(game.winAmount), 0);
    const houseProfit = totalBet - totalWon;

    // Group by users
    const userStats = {};
    games.forEach(game => {
      if (!userStats[game.userId]) {
        userStats[game.userId] = {
          totalGames: 0,
          wins: 0,
          losses: 0,
          totalBet: 0,
          totalWon: 0,
        };
      }
      
      userStats[game.userId].totalGames++;
      if (game.result === GameResult.WIN) {
        userStats[game.userId].wins++;
      } else {
        userStats[game.userId].losses++;
      }
      userStats[game.userId].totalBet += Number(game.betAmount);
      userStats[game.userId].totalWon += Number(game.winAmount);
    });

    return {
      overall: {
        totalGames,
        wins,
        losses,
        winRate: totalGames > 0 ? ((wins / totalGames) * 100).toFixed(2) : 0,
        totalBet: totalBet.toFixed(2),
        totalWon: totalWon.toFixed(2),
        houseProfit: houseProfit.toFixed(2),
        totalUsers: Object.keys(userStats).length,
      },
      userStats,
    };
  }

  async getAllGameHistory(): Promise<GameThimbles[]> {
    return this.gameSessionRepository.find({
      order: { createdAt: 'DESC' },
      take: 200, // Limit to last 200 games for performance
    });
  }
}