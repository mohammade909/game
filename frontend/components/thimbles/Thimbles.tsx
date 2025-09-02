
'use client'
import React, { useState, useEffect } from 'react';
import { Trophy, History, TrendingUp, Coins, Eye, EyeOff } from 'lucide-react';
import { ThimblesStats } from '@/lib/api';
import {thimblesService} from '@/lib/api'

interface GameResult {
  result: 'win' | 'loss';
  winningCup: number;
  winAmount: number;
  selectedCup: number;
  betAmount: number;
}

interface GameHistoryItem {
  id: string;
  result: 'win' | 'loss';
  betAmount: number;
  selectedCup: number;
  winningCup: number;
  winAmount?: number;
  createdAt: string;
}

type GameState = 'betting' | 'shuffling' | 'selecting' | 'revealing' | 'finished';

interface CupProps {
  position: number;
  isSelected: boolean;
  isWinning: boolean;
  onClick?: (position: number) => void;
  shufflePosition?: { x: number; y: number };
  isShuffling: boolean;
}


const ThimblesGame: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('betting');
  const [betAmount, setBetAmount] = useState<number>(10);
  const [selectedCup, setSelectedCup] = useState<number | null>(null);
  const [winningCup, setWinningCup] = useState<number | null>(null);
  const [gameResult, setGameResult] = useState<GameResult | null>(null);
  const [balance, setBalance] = useState<number>(1000);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [shufflePositions, setShufflePositions] = useState<{ [key: number]: { x: number; y: number } }>({});
  const [isShuffling, setIsShuffling] = useState<boolean>(false);

  // Enhanced shuffle animation with smoother transitions
  const startShuffleAnimation = () => {
    setIsShuffling(true);
    
    // More realistic shuffle sequence with smoother movements
    const shuffleSequence = [
      // Initial positions
      { 1: { x: 0, y: 0 }, 2: { x: 0, y: 0 }, 3: { x: 0, y: 0 } },
      // First cross movement - cups 1 and 3 swap
      { 1: { x: 60, y: -20 }, 2: { x: 0, y: 0 }, 3: { x: -60, y: -20 } },
      { 1: { x: 120, y: -10 }, 2: { x: 0, y: 0 }, 3: { x: -120, y: -10 } },
      { 1: { x: 180, y: 0 }, 2: { x: 0, y: 0 }, 3: { x: -180, y: 0 } },
      { 1: { x: 240, y: 10 }, 2: { x: 0, y: 0 }, 3: { x: -240, y: 10 } },
      { 1: { x: 300, y: 0 }, 2: { x: 0, y: 0 }, 3: { x: -300, y: 0 } },
      // Cups 1 and 3 in new positions, now move cup 2
      { 1: { x: 300, y: 0 }, 2: { x: -40, y: -25 }, 3: { x: -300, y: 0 } },
      { 1: { x: 300, y: 0 }, 2: { x: -80, y: -35 }, 3: { x: -300, y: 0 } },
      { 1: { x: 300, y: 0 }, 2: { x: -120, y: -30 }, 3: { x: -300, y: 0 } },
      { 1: { x: 300, y: 0 }, 2: { x: -160, y: -20 }, 3: { x: -300, y: 0 } },
      { 1: { x: 300, y: 0 }, 2: { x: -200, y: -10 }, 3: { x: -300, y: 0 } },
      { 1: { x: 300, y: 0 }, 2: { x: -300, y: 0 }, 3: { x: -300, y: 0 } },
      // Now move cups back with circular motion
      { 1: { x: 250, y: -30 }, 2: { x: -250, y: 30 }, 3: { x: -250, y: -30 } },
      { 1: { x: 200, y: -45 }, 2: { x: -200, y: 45 }, 3: { x: -200, y: -45 } },
      { 1: { x: 150, y: -50 }, 2: { x: -150, y: 50 }, 3: { x: -150, y: -50 } },
      { 1: { x: 100, y: -45 }, 2: { x: -100, y: 45 }, 3: { x: -100, y: -45 } },
      { 1: { x: 50, y: -30 }, 2: { x: -50, y: 30 }, 3: { x: -50, y: -30 } },
      { 1: { x: 25, y: -15 }, 2: { x: -25, y: 15 }, 3: { x: -25, y: -15 } },
      { 1: { x: 10, y: -5 }, 2: { x: -10, y: 5 }, 3: { x: -10, y: -5 } },
      // Final settling
      { 1: { x: 0, y: 0 }, 2: { x: 0, y: 0 }, 3: { x: 0, y: 0 } }
    ];

    let stepIndex = 0;
    const interval = setInterval(() => {
      if (stepIndex < shuffleSequence.length) {
        setShufflePositions(shuffleSequence[stepIndex]);
        stepIndex++;
      } else {
        clearInterval(interval);
        setIsShuffling(false);
        setShufflePositions({});
        // Transition to selecting state
        setGameState('selecting');
      }
    }, 150); // Faster frame rate for smoother animation
  };

  const startGame = async (): Promise<void> => {
    if (betAmount <= 0 || betAmount > balance) {
      setError('Invalid bet amount');
      return;
    }

    setError('');
    setGameState('shuffling');
    
    // Start shuffle animation
    startShuffleAnimation();
  };

  const selectCup = async (cupNumber: number): Promise<void> => {
    if (gameState !== 'selecting') return;

    setSelectedCup(cupNumber);
    setGameState('revealing');
    setIsLoading(true);

    try {
      const result = await thimblesService.playGame({
        betAmount,
        selectedCup: cupNumber
      });

      setWinningCup(result.winningCup);
      setGameResult(result);
      
      // Update balance based on result
      if (result.result === 'win') {
        setBalance(prev => prev - betAmount + result.winAmount);
      } else {
        setBalance(prev => prev - betAmount);
      }

      // Show result for 3 seconds
      setTimeout(() => {
        resetGame();
      }, 3000);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An error occurred';
      setError(errorMessage);
      setGameState('betting');
    } finally {
      setIsLoading(false);
    }
  };

  const resetGame = (): void => {
    setGameState('betting');
    setSelectedCup(null);
    setWinningCup(null);
    setGameResult(null);
    setError('');
  };

  const handleBetAmountChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const value = parseInt(e.target.value) || 1;
    setBetAmount(Math.max(1, value));
  };

  const doubleBet = (): void => {
    setBetAmount(Math.min(balance, betAmount * 2));
  };

  const Cup: React.FC<CupProps> = ({ position, isSelected, isWinning, onClick, shufflePosition, isShuffling }) => {
    const transform = shufflePosition ? `translate(${shufflePosition.x}px, ${shufflePosition.y}px)` : '';
    
    return (
      <div
        className={`relative cursor-pointer transition-all duration-150 ease-out ${
          isSelected ? 'scale-110' : gameState === 'selecting' ? 'hover:scale-105' : ''
        } ${isShuffling ? 'z-10' : ''}`}
        style={{ 
          transform,
          // Add subtle rotation during shuffle for more dynamic movement
          ...(isShuffling && shufflePosition && {
            transform: `${transform} rotate(${shufflePosition.x * 0.1}deg)`
          })
        }}
        onClick={() => onClick && onClick(position)}
      >
        <div className={`w-32 h-32 rounded-full flex items-center justify-center relative transition-all duration-300 ${
          isSelected ? 'scale-110' : ''
        }`}>
          {/* Cup Shadow - enhanced during shuffle */}
          <div className={`absolute inset-0 bg-black/20 rounded-full blur-sm transform transition-all duration-150 ${
            isShuffling ? 'translate-y-3 scale-110' : 'translate-y-2'
          }`}></div>
          
          {/* Cup Base */}
          <div className={`relative w-28 h-28 transition-all duration-300 ${
            isSelected ? 'animate-pulse' : ''
          } ${isShuffling ? 'drop-shadow-lg' : ''}`}>
            {/* Cup Body */}
            <div className="absolute inset-0 bg-gradient-to-b from-amber-400 via-amber-600 to-amber-800 rounded-full border-4 border-amber-900 shadow-2xl">
              {/* Cup Rim */}
              <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 w-24 h-6 bg-gradient-to-b from-amber-300 to-amber-500 rounded-full border-2 border-amber-700 shadow-lg"></div>
              
              {/* Cup Handle */}
              <div className="absolute right-0 top-1/2 transform translate-x-2 -translate-y-1/2 w-6 h-8 border-4 border-amber-700 rounded-full bg-transparent"></div>
              
              {/* Cup Shine - enhanced during movement */}
              <div className={`absolute top-3 left-4 w-4 h-6 bg-white/30 rounded-full blur-sm transition-opacity duration-150 ${
                isShuffling ? 'opacity-60' : 'opacity-100'
              }`}></div>
              
              {/* Cup Bottom Highlight */}
              <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 w-16 h-2 bg-amber-900/50 rounded-full"></div>
            </div>
            
            {/* Motion blur effect during shuffle */}
            {isShuffling && shufflePosition && Math.abs(shufflePosition.x) > 50 && (
              <div className="absolute inset-0 rounded-full bg-amber-500/20 blur-md"></div>
            )}
            
            {/* Selection Glow */}
            {isSelected && (
              <div className="absolute inset-0 rounded-full animate-ping">
                <div className="w-full h-full bg-yellow-400/30 rounded-full"></div>
              </div>
            )}
            
            {/* Winning Glow */}
            {isWinning && gameState === 'revealing' && (
              <div className="absolute inset-0 rounded-full animate-pulse">
                <div className="w-full h-full bg-green-400/50 rounded-full"></div>
              </div>
            )}
          </div>
          
          {/* Ball - only show when revealing and this is the winning cup */}
          {gameState === 'revealing' && isWinning && (
            <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 animate-bounce">
              {/* Ball Shadow */}
              <div className="absolute top-6 left-1/2 transform -translate-x-1/2 w-6 h-2 bg-black/30 rounded-full blur-sm"></div>
              
              {/* Ball */}
              <div className="relative w-8 h-8">
                {/* Ball Base */}
                <div className="absolute inset-0 bg-gradient-to-br from-red-400 via-red-500 to-red-700 rounded-full border-2 border-red-800 shadow-lg"></div>
                
                {/* Ball Highlight */}
                <div className="absolute top-1 left-2 w-3 h-3 bg-gradient-to-br from-white/80 to-white/40 rounded-full blur-sm"></div>
                
                {/* Ball Shine */}
                <div className="absolute top-0.5 left-1.5 w-2 h-2 bg-white/90 rounded-full"></div>
                
                {/* Ball Sparkle Effect */}
                <div className="absolute -top-1 -right-1 w-1 h-1 bg-yellow-300 rounded-full animate-ping"></div>
                <div className="absolute -bottom-1 -left-1 w-1 h-1 bg-yellow-300 rounded-full animate-ping" style={{ animationDelay: '0.5s' }}></div>
              </div>
            </div>
          )}
        </div>
        
        {/* Cup Label */}
        <div className="text-center mt-3">
          <div className={`font-bold text-lg transition-all duration-300 ${
            isSelected ? 'text-yellow-400 scale-110' : 
            isWinning ? 'text-green-400' : 
            'text-white'
          } ${isShuffling ? 'opacity-75' : 'opacity-100'}`}>
            Cup {position}
          </div>
        </div>
      </div>
    );
  };

  const getGameStatusText = (): string => {
    switch (gameState) {
      case 'betting':
        return 'Place Your Bet';
      case 'shuffling':
        return 'Shuffling Cups...';
      case 'selecting':
        return 'Select a Cup';
      case 'revealing':
        return 'Revealing Result...';
      default:
        return 'Game Over';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-5xl font-bold text-white mb-2 bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
            🎪 Thimbles Game
          </h1>
          <p className="text-gray-300 text-lg">Find the magical ball under the golden cup and win big!</p>
        </div>

        {/* Game Card */}
        <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8 shadow-2xl">
          {/* Balance and Status */}
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-yellow-500/20 rounded-full">
                <Coins className="w-8 h-8 text-yellow-400" />
              </div>
              <div>
                <div className="text-sm text-gray-300">Your Balance</div>
                <span className="text-2xl font-bold text-white">${balance}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-white text-sm">Game Status</div>
              <div className="text-yellow-400 font-semibold capitalize text-lg">
                {getGameStatusText()}
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-4 mb-6 animate-pulse">
              <p className="text-red-200 font-medium">{error}</p>
            </div>
          )}

   

          {/* Shuffling Animation Status */}
          {gameState === 'shuffling' && (
            <div className="text-center space-y-4 mb-8">
              <div className="text-yellow-400 text-2xl font-bold animate-pulse">
                🌟 Watch the magic shuffle... 🌟
              </div>
              <div className="flex justify-center space-x-2">
                <div className="w-3 h-3 bg-yellow-400 rounded-full animate-bounce"></div>
                <div className="w-3 h-3 bg-yellow-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-3 h-3 bg-yellow-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
              <p className="text-gray-300 text-sm animate-pulse">Keep your eyes on the cups!</p>
            </div>
          )}

          {/* Game Result */}
          {gameState === 'revealing' && gameResult && (
            <div className="text-center space-y-4 mb-8">
              <div className={`text-4xl font-bold animate-bounce ${
                gameResult.result === 'win' ? 'text-green-400' : 'text-red-400'
              }`}>
                {gameResult.result === 'win' ? '🎉 WINNER! 🎉' : '💔 Try Again! 💔'}
              </div>
              {gameResult.result === 'win' && (
                <div className="text-green-400 font-bold text-2xl animate-pulse">
                  💰 Won ${gameResult.winAmount} 💰
                </div>
              )}
              <p className="text-gray-300 text-lg">
                You chose Cup {selectedCup}, the magic ball was under Cup {winningCup}
              </p>
            </div>
          )}

          {/* Cups Game Area */}
          <div className="text-center space-y-8">
            {gameState === 'selecting' && (
              <p className="text-white text-xl font-medium animate-pulse">
                ✨ Choose wisely! The magic ball awaits... ✨
              </p>
            )}

            {/* Cups Container */}
            <div className="relative overflow-hidden">
              <div className="flex justify-center space-x-12 py-12">
                {[1, 2, 3].map((position) => (
                  <Cup
                    key={position}
                    position={position}
                    isSelected={selectedCup === position}
                    isWinning={winningCup === position}
                    onClick={gameState === 'selecting' ? selectCup : undefined}
                    shufflePosition={shufflePositions[position]}
                    isShuffling={isShuffling}
                  />
                ))}
              </div>
            </div>

            {/* Loading */}
            {isLoading && (
              <div className="flex justify-center space-y-4">
                <div className="flex flex-col items-center space-y-4">
                  <div className="w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-white animate-pulse">Revealing the magic...</p>
                </div>
              </div>
            )}

            {/* Reset Button */}
            {gameState === 'revealing' && !isLoading && (
              <button
                onClick={resetGame}
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-8 py-3 rounded-xl transition-all transform hover:scale-105 shadow-lg font-bold"
              >
                🎮 Play Again
              </button>
            )}
          </div>


                 {/* Betting Section */}
          {gameState === 'betting' && (
            <div className="text-center space-y-6 mb-8">
              <div className="flex justify-center items-center space-x-6">
                <label className="text-white font-medium text-lg">Bet Amount:</label>
                <input
                  type="number"
                  value={betAmount}
                  onChange={handleBetAmountChange}
                  className="w-40 px-4 py-3 bg-white/20 border border-white/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent transition-all text-center font-bold text-lg"
                  min="1"
                  max={balance}
                  placeholder="Enter amount"
                />
                <button
                  onClick={doubleBet}
                  className="px-6 py-3 bg-orange-500/20 border border-orange-500/30 rounded-xl text-orange-400 hover:bg-orange-500/30 transition-all font-bold"
                >
                  Double
                </button>
              </div>
              <button
                onClick={startGame}
                disabled={betAmount <= 0 || betAmount > balance}
                className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white px-12 py-4 text-xl font-bold rounded-xl transition-all transform hover:scale-105 shadow-lg"
              >
                🎲 Start Game
              </button>
            </div>
          )}
        </div>

        {/* Stats and History */}
        <div className="grid md:grid-cols-2 gap-6">
          <GameStats />
          <GameHistory />
        </div>
      </div>
    </div>
  );
};
const GameStats: React.FC = () => {
  const [stats, setStats] = useState<ThimblesStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchStats = async (): Promise<void> => {
      try {
        const data = await thimblesService.getStats();
        console.log(data)
        setStats(data);
      } catch (error) {
        console.error('Error loading stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg p-6">
        <div className="text-white">Loading stats...</div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg p-6">
        <div className="text-white">No stats available</div>
      </div>
    );
  }

  return (
    <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg">
      <div className="p-4 border-b border-white/20">
        <h3 className="flex items-center space-x-2 text-white font-bold text-lg">
          <TrendingUp className="w-5 h-5" />
          <span>Game Statistics</span>
        </h3>
      </div>
      <div className="p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-white">{stats.totalGames}</div>
            <div className="text-gray-300">Total Games</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-400">{stats.winRate}%</div>
            <div className="text-gray-300">Win Rate</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-400">{stats.totalWon}</div>
            <div className="text-gray-300">Wins</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-400">{stats.losses}</div>
            <div className="text-gray-300">Losses</div>
          </div>
        </div>
        <div className="border-t border-white/20 pt-4">
          <div className="flex justify-between text-white">
            <span>Total Bet:</span>
            <span className="font-bold">${stats.totalBet}</span>
          </div>
          <div className="flex justify-between text-white">
            <span>Total Payout:</span>
            <span className="font-bold">${stats.win}</span>
          </div>
          <div className="flex justify-between text-white">
            <span>Net Profit:</span>
            <span className={`font-bold ${Number(stats.netProfit) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              ${stats.netProfit}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const GameHistory: React.FC = () => {
  const [history, setHistory] = useState<GameHistoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchHistory = async (): Promise<void> => {
      try {
        const data = await thimblesService.getHistory();
        console.log(data)
        setHistory(data);
      } catch (error) {
        console.error('Error loading history:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  if (loading) {
    return (
      <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg p-6">
        <div className="text-white">Loading history...</div>
      </div>
    );
  }

  return (
    <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg">
      <div className="p-4 border-b border-white/20">
        <h3 className="flex items-center space-x-2 text-white font-bold text-lg">
          <History className="w-5 h-5" />
          <span>Recent Games</span>
        </h3>
      </div>
      <div className="p-6">
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {history.length === 0 ? (
            <div className="text-gray-400 text-center py-4">No games played yet</div>
          ) : (
            history?.map((game) => (
              <div
                key={game.id}
                className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10"
              >
                <div className="flex items-center space-x-3">
                  <span className={`px-2 py-1 rounded text-xs font-bold ${
                    game.result === 'win' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
                  }`}>
                    {game.result}
                  </span>
                  <div className="text-white">
                    <div className="text-sm">
                      Bet: ${game.betAmount} • Guess: Cup {game.selectedCup} • Actual: Cup {game.winningCup}
                    </div>
                    <div className="text-xs text-gray-400">
                      {new Date(game.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`font-bold ${game.result === 'win' ? 'text-green-400' : 'text-red-400'}`}>
                    {game.result === 'win' ? `+$${game.winAmount || 0}` : `-$${game.betAmount}`}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ThimblesGame;