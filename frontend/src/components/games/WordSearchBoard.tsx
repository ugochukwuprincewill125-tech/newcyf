import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { HelpCircle, RotateCcw, Trophy } from 'lucide-react';
import { gameService } from '../../services/game.service';
import type { GameAttemptResult } from '../../services/game.service';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../services/api';
import type { WordSearchGame } from '../../types';

interface CellCoord {
  r: number;
  c: number;
}

interface PlacedWord {
  word: string;
  cells: CellCoord[];
}

function buildGrid(size: number, words: string[], allowBackward: boolean): { grid: string[][]; placed: PlacedWord[] } {
  const grid: string[][] = Array.from({ length: size }, () => Array(size).fill(''));
  const placed: PlacedWord[] = [];

  const dirs: Array<[number, number]> = [
    [0, 1],
    [1, 0],
    [1, 1],
    [-1, 1],
  ];
  if (allowBackward) {
    dirs.push([0, -1], [-1, 0], [-1, -1], [1, -1]);
  }

  const sorted = [...words].sort((a, b) => b.length - a.length);
  for (const raw of sorted) {
    const w = raw.toUpperCase().replace(/[^A-Z]/g, '');
    if (!w || w.length > size) continue;
    let done = false;
    for (let attempt = 0; attempt < 120 && !done; attempt++) {
      const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
      const r0 = Math.floor(Math.random() * size);
      const c0 = Math.floor(Math.random() * size);
      const rEnd = r0 + dr * (w.length - 1);
      const cEnd = c0 + dc * (w.length - 1);
      if (rEnd < 0 || rEnd >= size || cEnd < 0 || cEnd >= size) continue;

      let fits = true;
      const coords: CellCoord[] = [];
      for (let i = 0; i < w.length; i++) {
        const rr = r0 + dr * i;
        const cc = c0 + dc * i;
        if (grid[rr][cc] !== '' && grid[rr][cc] !== w[i]) {
          fits = false;
          break;
        }
        coords.push({ r: rr, c: cc });
      }
      if (fits) {
        coords.forEach((pt, idx) => {
          grid[pt.r][pt.c] = w[idx];
        });
        placed.push({ word: w, cells: coords });
        done = true;
      }
    }
  }

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) {
        grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
  }
  return { grid, placed };
}

function lineBetween(a: CellCoord, b: CellCoord): CellCoord[] {
  const dr = b.r - a.r;
  const dc = b.c - a.c;
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  if (steps === 0) return [a];
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return [];
  const stepR = dr === 0 ? 0 : dr / Math.abs(dr);
  const stepC = dc === 0 ? 0 : dc / Math.abs(dc);
  const cells: CellCoord[] = [];
  for (let i = 0; i <= steps; i++) {
    cells.push({ r: a.r + stepR * i, c: a.c + stepC * i });
  }
  return cells;
}

export function WordSearchBoard({
  game,
  onExit,
  onCompleted,
}: {
  game: WordSearchGame;
  onExit: () => void;
  onCompleted: () => void;
}) {
  const { showToast } = useToast();
  const [seedTick, setSeedTick] = useState(0);

  const { grid, placed } = useMemo(
    () => buildGrid(game.grid_size, game.words.map((w) => w.word), Boolean(game.allow_backward)),
    [game, seedTick]
  );

  const [dragStart, setDragStart] = useState<CellCoord | null>(null);
  const [hoverCell, setHoverCell] = useState<CellCoord | null>(null);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [foundCellKeys, setFoundCellKeys] = useState<Set<string>>(new Set());
  const [hintCellKey, setHintCellKey] = useState<string | null>(null);
  const [sessionKey, setSessionKey] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<GameAttemptResult | null>(null);

  useEffect(() => {
    if (result) return;
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [result]);

  useEffect(() => {
    let active = true;
    gameService.startWordSearch(game.id)
      .then((session) => { if (active) setSessionKey(session.session_key); })
      .catch((err) => showToast(extractApiError(err), 'error'));
    return () => { active = false; };
  }, [game.id, showToast]);

  const activeLine = useMemo(() => {
    if (!dragStart || !hoverCell) return [];
    return lineBetween(dragStart, hoverCell);
  }, [dragStart, hoverCell]);

  const activeSet = useMemo(() => new Set(activeLine.map((p) => `${p.r}-${p.c}`)), [activeLine]);

  const finishSelection = (endCoord: CellCoord) => {
    if (!dragStart) return;
    const cells = lineBetween(dragStart, endCoord);
    setDragStart(null);
    setHoverCell(null);
    if (cells.length < 2) return;

    const str = cells.map((p) => grid[p.r][p.c]).join('');
    const rev = str.split('').reverse().join('');
    const targetWords = placed.map((p) => p.word);
    const matched = targetWords.find((w) => (w === str || w === rev) && !foundWords.includes(w));

    if (matched) {
      const nextFound = [...foundWords, matched];
      setFoundWords(nextFound);
      setFoundCellKeys((prev) => {
        const next = new Set(prev);
        cells.forEach((p) => next.add(`${p.r}-${p.c}`));
        return next;
      });
      setHintCellKey(null);
      showToast(`Found "${matched}"!`, 'success');

      if (nextFound.length === placed.length) {
        submitScore(nextFound);
      }
    }
  };

  const submitScore = async (wordsToSubmit = foundWords) => {
    if (!sessionKey) {
      showToast('Starting your game session. Try again in a moment.', 'error');
      return;
    }
    try {
      const res = await gameService.submitWordSearch(game.id, {
        session_key: sessionKey,
        found_words: wordsToSubmit,
      });
      setResult(res);
      onCompleted();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    }
  };

  const triggerHint = async () => {
    const remaining = placed.find((p) => !foundWords.includes(p.word));
    if (!remaining) return;
    if (!sessionKey) {
      showToast('Starting your game session. Try the hint again in a moment.', 'error');
      return;
    }
    try {
      await gameService.useWordSearchHint(game.id, sessionKey);
      const first = remaining.cells[0];
      setHintCellKey(`${first.r}-${first.c}`);
    } catch (err) {
      showToast(extractApiError(err), 'error');
    }
  };

  const handleRestart = () => {
    setSeedTick((t) => t + 1);
    setFoundWords([]);
    setFoundCellKeys(new Set());
    setHintCellKey(null);
    setElapsed(0);
    setResult(null);
    setDragStart(null);
    setHoverCell(null);
    setSessionKey('');
    gameService.startWordSearch(game.id)
      .then((session) => setSessionKey(session.session_key))
      .catch((err) => showToast(extractApiError(err), 'error'));
  };

  return (
    <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E3EAF3]">
        <div>
          <p className="text-xs font-semibold text-[#2456A4] capitalize">
            {game.category_name} · {game.difficulty}
          </p>
          <h2 className="font-display text-xl font-bold text-[#17243A]">{game.title}</h2>
          {game.instructions && <p className="text-xs text-[#526075] mt-1 max-w-xl">{game.instructions}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
          <span className="px-3 py-1.5 rounded-lg bg-[#F5F8FC] border border-[#E3EAF3]">
            Found: {foundWords.length}/{placed.length}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-[#F5F8FC] border border-[#E3EAF3] text-[#123B78] font-semibold">
            {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
          </span>
          {!result && (
            <button
              type="button"
              onClick={() => void triggerHint()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E3EAF3] font-sans font-semibold text-[#123B78]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Hint (-5 pts)
            </button>
          )}
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E3EAF3] font-sans font-semibold text-[#17243A]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
          <button type="button" onClick={onExit} className="px-3 py-1.5 font-sans font-semibold text-[#526075] hover:text-[#123B78]">
            Back to Games
          </button>
        </div>
      </div>

      {result ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="py-10 text-center space-y-4">
          <Trophy className="h-12 w-12 text-[#123B78] mx-auto" />
          <h3 className="font-display text-2xl font-extrabold text-[#17243A]">Word Search Complete</h3>
          <p className="text-sm text-[#526075]">
            Verified Score: <span className="font-mono font-bold text-[#123B78]">{result.score} pts</span> ·{' '}
            <span className="tabular-nums">{result.correct}/{result.total}</span> words found
            {result.is_personal_best && <span className="block mt-1 font-semibold text-emerald-700">New personal best · +{result.points_awarded} pts</span>}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button type="button" onClick={handleRestart} className="px-5 py-2.5 rounded-lg bg-[#123B78] text-white text-sm font-semibold">
              Play Again
            </button>
            <button type="button" onClick={onExit} className="px-5 py-2.5 rounded-lg border border-[#E3EAF3] text-sm font-semibold">
              All Games
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive Letter Grid */}
          <div className="lg:col-span-8 overflow-x-auto">
            <p className="text-xs text-[#526075] mb-3">
              Click or tap and drag from the first letter to the last letter of any word (horizontal, vertical, or diagonal).
            </p>
            <div
              className="inline-grid gap-1 select-none touch-none bg-[#F5F8FC] p-3 rounded-xl border border-[#E3EAF3]"
              style={{ gridTemplateColumns: `repeat(${game.grid_size}, minmax(28px, 38px))` }}
              onMouseLeave={() => {
                if (dragStart && hoverCell) finishSelection(hoverCell);
              }}
              onTouchStart={(e) => {
                const touch = e.touches[0];
                if (!touch) return;
                const el = document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null;
                const cell = el?.closest<HTMLElement>('[data-cell]')?.dataset.cell;
                if (!cell) return;
                const [r, c] = cell.split('-').map(Number);
                setDragStart({ r, c });
                setHoverCell({ r, c });
              }}
              onTouchMove={(e) => {
                const touch = e.touches[0];
                if (!touch) return;
                const el = document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null;
                const cell = el?.closest<HTMLElement>('[data-cell]')?.dataset.cell;
                if (!cell || !dragStart) return;
                const [r, c] = cell.split('-').map(Number);
                setHoverCell({ r, c });
              }}
              onTouchEnd={(e) => {
                const touch = e.changedTouches[0];
                if (!touch) return;
                const el = document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null;
                const cell = el?.closest<HTMLElement>('[data-cell]')?.dataset.cell;
                if (!cell) return;
                const [r, c] = cell.split('-').map(Number);
                finishSelection({ r, c });
              }}
            >
              {grid.map((row, r) =>
                row.map((letter, c) => {
                  const key = `${r}-${c}`;
                  const isActive = activeSet.has(key);
                  const isFound = foundCellKeys.has(key);
                  const isHint = hintCellKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      data-cell={key}
                      onMouseDown={() => {
                        setDragStart({ r, c });
                        setHoverCell({ r, c });
                      }}
                      onMouseEnter={() => {
                        if (dragStart) setHoverCell({ r, c });
                      }}
                      onMouseUp={() => finishSelection({ r, c })}
                      onClick={() => {
                        // Tap-start, tap-end accessibility for touch devices
                        if (!dragStart) {
                          setDragStart({ r, c });
                          setHoverCell({ r, c });
                        } else if (dragStart.r !== r || dragStart.c !== c) {
                          finishSelection({ r, c });
                        }
                      }}
                      className={`h-8 sm:h-9 rounded-md font-mono text-sm sm:text-base font-bold transition-colors flex items-center justify-center ${
                        isActive
                          ? 'bg-[#3976D5] text-white'
                          : isFound
                          ? 'bg-[#123B78] text-white'
                          : isHint
                          ? 'bg-amber-200 text-[#17243A] ring-2 ring-amber-500'
                          : 'bg-white text-[#17243A] border border-[#E3EAF3] hover:bg-[#EAF1FB]'
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Remaining Word List */}
          <div className="lg:col-span-4 rounded-xl border border-[#E3EAF3] bg-[#F5F8FC] p-5 space-y-4">
            <h3 className="font-display text-base font-bold text-[#17243A]">Words to Find</h3>
            <ul className="space-y-2.5">
              {game.words.map((w) => {
                const upper = w.word.toUpperCase();
                const isDone = foundWords.includes(upper);
                return (
                  <li key={w.id} className="text-sm">
                    <span className={`font-mono font-bold ${isDone ? 'line-through text-[#526075]' : 'text-[#123B78]'}`}>
                      {upper}
                    </span>
                    {w.clue && <p className="text-xs text-[#526075]">{w.clue}</p>}
                  </li>
                );
              })}
            </ul>
            {foundWords.length > 0 && (
              <button
                type="button"
                onClick={() => submitScore(foundWords)}
                className="w-full py-2.5 rounded-lg bg-[#123B78] text-white text-xs font-semibold hover:bg-[#081D3A]"
              >
                Finish & Submit Progress
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
