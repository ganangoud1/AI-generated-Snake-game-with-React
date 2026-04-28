import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Music, Volume2, VolumeX, Trophy } from 'lucide-react';

const TRACKS = [
  {
    id: 1,
    title: "Neon Horizon",
    artist: "AI Generated (Dummy)",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
  },
  {
    id: 2,
    title: "Cybernetic Pulse",
    artist: "AI Generated (Dummy)",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
  },
  {
    id: 3,
    title: "Synthwave Dreams",
    artist: "AI Generated (Dummy)",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
  }
];

// Snake Game Constants
const CELL_SIZE = 20;
const GRID_W = 30;
const GRID_H = 20;
const CANVAS_W = 600;
const CANVAS_H = 400;
const TICK_RATE = 100; // ms per frame

type Point = { x: number; y: number };

export default function App() {
  // === Audio Player State ===
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // === Snake Game State ===
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  // Mutable game state to avoid stale closures in interval
  const gameState = useRef({
    snake: [{ x: 10, y: 10 }] as Point[],
    food: { x: 15, y: 10 } as Point,
    direction: { x: 0, y: -1 } as Point, // going UP initially
    nextDirection: { x: 0, y: -1 } as Point,
    isGameOver: false
  });

  // === Audio Player Logic ===
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio playback failed", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  const togglePlayPause = () => setIsPlaying(!isPlaying);
  const playNextTrack = () => setCurrentTrackIndex((t) => (t + 1) % TRACKS.length);
  const playPrevTrack = () => setCurrentTrackIndex((t) => (t === 0 ? TRACKS.length - 1 : t - 1));
  const toggleMute = () => setIsMuted(!isMuted);

  // === Snake Game Logic ===
  const spawnFood = (snake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_W),
        y: Math.floor(Math.random() * GRID_H)
      };
      // Ensure food doesn't spawn on the snake
      const onSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    return newFood;
  };

  const startGame = () => {
    gameState.current = {
      snake: [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }],
      food: spawnFood([{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]),
      direction: { x: 0, y: -1 },
      nextDirection: { x: 0, y: -1 },
      isGameOver: false
    };
    setScore(0);
    setIsGameOver(false);
    setHasStarted(true);
    
    // Auto-play music if not playing when game starts
    if (!isPlaying) {
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === " " && (!hasStarted || isGameOver)) {
        startGame();
        return;
      }

      const { direction } = gameState.current;
      switch (e.key) {
        case 'ArrowUp':
          if (direction.y === 0) gameState.current.nextDirection = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
          if (direction.y === 0) gameState.current.nextDirection = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
          if (direction.x === 0) gameState.current.nextDirection = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
          if (direction.x === 0) gameState.current.nextDirection = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasStarted, isGameOver]);

  const drawGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { snake, food } = gameState.current;

    // Clear canvas
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Draw grid (optional, but looks cool for neon)
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= CANVAS_W; x += CELL_SIZE) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H); ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_H; y += CELL_SIZE) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); ctx.stroke();
    }

    // Draw snake glow
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#22d3ee';
    
    snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#67e8f9' : '#22d3ee'; // Head is brighter
      
      // Slightly smaller boxes for gap effect
      ctx.fillRect(
        segment.x * CELL_SIZE + 1, 
        segment.y * CELL_SIZE + 1, 
        CELL_SIZE - 2, 
        CELL_SIZE - 2
      );
    });

    // Draw food
    ctx.shadowColor = '#ec4899';
    ctx.fillStyle = '#ec4899';
    ctx.shadowBlur = 15;
    
    // Circle food
    ctx.beginPath();
    ctx.arc(
      food.x * CELL_SIZE + CELL_SIZE / 2,
      food.y * CELL_SIZE + CELL_SIZE / 2,
      CELL_SIZE / 2.5,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Reset shadow
    ctx.shadowBlur = 0;
  }, []);

  useEffect(() => {
    if (!hasStarted || isGameOver) {
      drawGame(); // Initial draw or game over state draw
      return;
    }

    const interval = setInterval(() => {
      const state = gameState.current;
      if (state.isGameOver) return;

      state.direction = state.nextDirection;
      const head = state.snake[0];
      const newHead = {
        x: head.x + state.direction.x,
        y: head.y + state.direction.y
      };

      // Collision detection (Walls)
      if (
        newHead.x < 0 || newHead.x >= GRID_W ||
        newHead.y < 0 || newHead.y >= GRID_H
      ) {
        state.isGameOver = true;
        setIsGameOver(true);
        return;
      }

      // Collision detection (Self)
      if (state.snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        state.isGameOver = true;
        setIsGameOver(true);
        return;
      }

      state.snake.unshift(newHead);

      // Check food
      if (newHead.x === state.food.x && newHead.y === state.food.y) {
        state.food = spawnFood(state.snake);
        setScore(s => {
          const newScore = s + 10;
          setHighScore(curr => Math.max(curr, newScore));
          return newScore;
        });
      } else {
        state.snake.pop(); // Remove tail if no food eaten
      }

      drawGame();
    }, TICK_RATE);

    return () => clearInterval(interval);
  }, [hasStarted, isGameOver, drawGame]);


  return (
    <div className="w-[1024px] h-[768px] mx-auto bg-neutral-950 text-neutral-100 font-sans overflow-hidden flex flex-col p-6 shadow-2xl rounded-2xl my-8">
      {/* Hidden Audio */}
      <audio
        ref={audioRef}
        src={TRACKS[currentTrackIndex].url}
        onEnded={playNextTrack}
        loop={false}
      />

      {/* Header Section */}
      <header className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-cyan-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.5)]">
            <svg className="w-6 h-6 text-black" fill="currentColor" viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tighter">SYNTH<span className="text-cyan-400">SNAKE</span></h1>
        </div>
        <div className="flex gap-8 items-center bg-neutral-900/50 px-6 py-2 border border-neutral-800 rounded-full flex-shrink-0">
          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase tracking-widest text-neutral-500">Score</span>
            <span className="text-xl font-mono text-cyan-400 font-bold">{score.toString().padStart(6, '0')}</span>
          </div>
          <div className="w-px h-8 bg-neutral-800"></div>
          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase tracking-widest text-neutral-500">High Score</span>
            <span className="text-xl font-mono text-neutral-400 font-bold">{highScore.toString().padStart(6, '0')}</span>
          </div>
        </div>
      </header>

      {/* Main App Content */}
      <main className="flex-1 grid grid-cols-12 gap-6 min-h-0">
        
        {/* Left: Playlist Sidebar */}
        <aside className="col-span-3 flex flex-col gap-4">
          <h2 className="text-xs uppercase tracking-widest text-neutral-500 font-semibold px-2 flex-shrink-0">Neural Playlist</h2>
          <div className="flex flex-col gap-2 overflow-y-auto min-h-0">
            {TRACKS.map((track, idx) => (
              <div 
                key={track.id} 
                onClick={() => {
                  setCurrentTrackIndex(idx);
                  if(!isPlaying) setIsPlaying(true);
                }}
                className={`cursor-pointer border p-3 rounded-xl flex items-center gap-3 transition-colors flex-shrink-0 ${
                  idx === currentTrackIndex 
                    ? 'bg-cyan-500/10 border-cyan-500/30' 
                    : 'hover:bg-neutral-900 border-transparent group'
                }`}
              >
                <div className="w-12 h-12 bg-neutral-800 rounded-lg flex-shrink-0 flex items-center justify-center relative overflow-hidden">
                   {idx === currentTrackIndex && <div className="absolute inset-0 bg-gradient-to-br from-cyan-500 to-purple-600 opacity-40"></div>}
                   {idx === currentTrackIndex ? (
                     <svg className="w-5 h-5 text-white relative z-10" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                   ) : (
                     <div className="w-1.5 h-1.5 bg-neutral-700 rounded-full"></div>
                   )}
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className={`text-sm font-bold truncate ${idx === currentTrackIndex ? 'text-cyan-400' : 'group-hover:text-white text-neutral-300'}`}>{track.title}</div>
                  <div className="text-xs text-neutral-500 truncate">{track.artist}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Player Controls */}
          <div className="mt-auto bg-neutral-900 border border-neutral-800 p-4 rounded-2xl flex-shrink-0">
            <div className="flex justify-between items-center mb-4">
              <button onClick={playPrevTrack} className="text-neutral-500 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6L19 18V6z"/></svg>
              </button>
              <button onClick={togglePlayPause} className="w-10 h-10 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform">
                {isPlaying 
                  ? <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                  : <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                }
              </button>
              <button onClick={playNextTrack} className="text-neutral-500 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
              </button>
            </div>
            <div className="h-1 bg-neutral-800 rounded-full overflow-hidden relative">
              {isPlaying && (
                <div className="absolute top-0 left-0 h-full bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.8)] animate-pulse w-full"></div>
              )}
            </div>
            <div className="flex items-center justify-between mt-3 px-1">
              <button onClick={toggleMute} className="text-neutral-500 hover:text-white transition-colors">
                {isMuted || volume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
            </div>
          </div>
        </aside>

        {/* Center: Snake Game Canvas */}
        <section className="col-span-9 bg-neutral-900 border-2 border-neutral-800 rounded-3xl relative overflow-hidden flex items-center justify-center group focus-within:border-cyan-500/50 transition-colors">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="block outline-none cursor-pointer"
            onClick={() => { if(!hasStarted || isGameOver) startGame(); }}
          />

          {(!hasStarted || isGameOver) && (
            <div className="absolute inset-0 bg-neutral-900/80 backdrop-blur-sm flex flex-col items-center justify-center text-center">
               {isGameOver ? (
                 <>
                   <h2 className="text-4xl font-bold tracking-tighter text-pink-500 drop-shadow-[0_0_15px_rgba(236,72,153,0.8)] mb-2">GAME OVER</h2>
                   <p className="text-neutral-400 mb-6 font-mono text-sm">Final Score: {score}</p>
                 </>
               ) : (
                 <div className="flex flex-col items-center gap-2 mb-6">
                   <h2 className="text-2xl font-bold tracking-tighter text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">READY TO PLAY</h2>
                 </div>
               )}
               <button
                 onClick={startGame}
                 className="px-6 py-2 bg-neutral-800 border border-neutral-700 hover:bg-neutral-700 text-cyan-400 text-sm uppercase tracking-widest font-bold rounded-lg transition-colors cursor-pointer"
               >
                 {isGameOver ? "Play Again" : "Start Game"}
               </button>
            </div>
          )}

          {/* Controls Indicator */}
          <div className="absolute bottom-6 right-6 flex flex-col gap-2 items-end pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity">
            <div className="flex gap-2">
              <kbd className="px-2 py-1 bg-neutral-800 border border-neutral-700 rounded text-[10px] text-neutral-400">&larr;</kbd>
              <kbd className="px-2 py-1 bg-neutral-800 border border-neutral-700 rounded text-[10px] text-neutral-400">&uarr;</kbd>
              <kbd className="px-2 py-1 bg-neutral-800 border border-neutral-700 rounded text-[10px] text-neutral-400">&darr;</kbd>
              <kbd className="px-2 py-1 bg-neutral-800 border border-neutral-700 rounded text-[10px] text-neutral-400">&rarr;</kbd>
            </div>
            <p className="text-[10px] text-neutral-500 uppercase font-bold tracking-widest">Navigation Controls</p>
          </div>

          <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_100px_rgba(0,0,0,0.8)]"></div>
        </section>
      </main>

      {/* Footer Info */}
      <footer className="mt-6 flex justify-between items-center text-[10px] uppercase tracking-widest text-neutral-600 flex-shrink-0">
        <div>System Status: <span className="text-green-500">Optimal</span></div>
        <div className="flex gap-4">
          <span>Session: {isPlaying ? 'Active' : 'Idle'}</span>
          <span>Buffer: 100%</span>
        </div>
        <div>Ver 0.8.2-NEON</div>
      </footer>
    </div>
  );
}
