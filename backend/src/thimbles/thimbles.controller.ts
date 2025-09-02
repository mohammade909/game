import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ThimblesService } from './thimbles.service';
import { PlayGameDto } from './dto/play-game.dto';
import { AdminGameSettingsDto, AdminManipulateGameDto } from './dto/admin-game.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guards';

@Controller('thimbles')
@UseGuards(JwtAuthGuard)
export class ThimblesController {
  constructor(private readonly gameService: ThimblesService) {}

  @Post('play')
  playGame(@Request() req, @Body() playGameDto: PlayGameDto) {
    const userId = req.user.id; 
    return this.gameService.playGame(userId, playGameDto);
  }

  @Get('history')
  getGameHistory(@Request() req) {
    const userId = req.user.id;
    return this.gameService.findUserGameHistory(userId);
  }

  @Get('stats')
  getGameStats(@Request() req) {
    const userId = req.user.id;
    return this.gameService.findGameStats(userId);
  }

  // Admin Routes
  @Post('admin/settings')
  @UseGuards(AdminGuard)
  updateGameSettings(@Body() settingsDto: AdminGameSettingsDto) {
    return this.gameService.updateGameSettings(settingsDto);
  }

  @Get('admin/settings')
  @UseGuards(AdminGuard)
  getGameSettings() {
    return this.gameService.getGameSettings();
  }

  @Post('admin/manipulate')
  @UseGuards(AdminGuard)
  manipulateGame(@Body() manipulateDto: AdminManipulateGameDto) {
    return this.gameService.setGameManipulation(manipulateDto);
  }

  @Get('admin/stats/all')
  @UseGuards(AdminGuard)
  getAllGameStats() {
    return this.gameService.getAllGameStats();
  }

  @Get('admin/history/all')
  @UseGuards(AdminGuard)
  getAllGameHistory() {
    return this.gameService.getAllGameHistory();
  }

  @Get('admin/stats/user/:userId')
  @UseGuards(AdminGuard)
  getUserStatsAdmin(@Param('userId') userId: string) {
    return this.gameService.findGameStats(userId);
  }
}