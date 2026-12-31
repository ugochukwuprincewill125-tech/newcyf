import React, { useEffect, useState } from 'react';
import { Gamepad2, Grid3X3, Puzzle, Trophy } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { PuzzleBoard } from '../../components/games/PuzzleBoard';
import { WordSearchBoard } from '../../components/games/WordSearchBoard';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { gameService } from '../../services/game.service';
import { contentService } from '../../services/content.service';
import { familyService } from '../../services/family.service';
import { extractApiError } from '../../services/api';
import type { AchievementItem, Family, PuzzleGame, WordSearchGame } from '../../types';

export function GamesHubPage() {
  const [puzzles, setPuzzles] = useState<PuzzleGame[]>([]);
  const [wordSearches, setWordSearches] = useState<WordSearchGame[]>([]);
  const [leaderboard, setLeaderboard] = useState<{
    individuals: Array<{ user_id: number; full_name: string; family_name: string; family_color: string; points: number; games_played: number }>;
    history: Array<{ id: number; member_name: string; game_title: string; calculated_score: number; created_at: string }>;
  }>({ individuals: [], history: [] });
  const [familyStandings, setFamilyStandings] = useState<Family[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [difficulty, setDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [activePuzzle, setActivePuzzle] = useState<PuzzleGame | null>(null);
  const [activeWordSearch, setActiveWordSearch] = useState<WordSearchGame | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, ws, lb, fams, ach] = await Promise.all([
        gameService.listPuzzles(),
        gameService.listWordSearches(),
        gameService.leaderboard(),
        familyService.leaderboard(),
        contentService.listAchievements().catch(() => [] as AchievementItem[]),
      ]);
      setPuzzles(p);
      setWordSearches(ws);
      setLeaderboard(lb);
      setFamilyStandings(fams);
      setAchievements(ach);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load Bible games and leaderboards.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (activePuzzle) {
    return (
      <PageTransition>
        <PuzzleBoard puzzle={activePuzzle} onExit={() => setActivePuzzle(null)} onCompleted={load} />
      </PageTransition>
    );
  }

  if (activeWordSearch) {
    return (
      <PageTransition>
        <WordSearchBoard game={activeWordSearch} onExit={() => setActiveWordSearch(null)} onCompleted={load} />
      </PageTransition>
    );
  }

  const filteredPuzzles = puzzles.filter((p) => difficulty === 'all' || p.difficulty === difficulty);
  const filteredWs = wordSearches.filter((w) => difficulty === 'all' || w.difficulty === difficulty);

  return (
    <PageTransition>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B102E] tracking-tight">Bible Games & Challenges</h1>
            <p className="text-sm text-slate-600 mt-1">
              Play interactive Scripture Puzzles and Word Searches. All scores are verified on the server and boost your family standings.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-white border border-[#E2E5F2] p-1 self-start shadow-sm">
            {(['all', 'easy', 'medium', 'hard'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  difficulty === d ? 'text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#0012D8)]' : 'text-slate-600 hover:text-[#0B102E]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <>
            {/* Games Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Puzzle Games */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-[var(--family-muted,#0012D8)]">
                  <Puzzle className="h-5 w-5" />
                  <h2 className="font-display text-lg font-bold text-[#17243A]">Scripture Puzzle Games</h2>
                </div>
                {filteredPuzzles.length === 0 ? (
                  <EmptyState title="No Puzzles Match" description="Choose another difficulty level." />
                ) : (
                  <div className="space-y-3">
                    {filteredPuzzles.map((p) => (
                      <div key={p.id} className="rounded-xl border border-[#E3EAF3] bg-white p-5 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-[#0012D8] font-semibold capitalize">
                            {p.category_name} · {p.difficulty} · {p.questions.length} clues
                          </p>
                          <h3 className="font-display text-base font-bold text-[#17243A] mt-0.5">{p.title}</h3>
                          {p.instructions && <p className="text-xs text-[#526075] mt-1 line-clamp-2">{p.instructions}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => setActivePuzzle(p)}
                          className="px-4 py-2 rounded-lg text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#0012D8)] text-xs font-semibold hover:brightness-95 whitespace-nowrap"
                        >
                          Play Puzzle
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Word Search Games */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-[var(--family-muted,#0012D8)]">
                  <Grid3X3 className="h-5 w-5" />
                  <h2 className="font-display text-lg font-bold text-[#17243A]">Bible Word Search</h2>
                </div>
                {filteredWs.length === 0 ? (
                  <EmptyState title="No Word Searches Match" description="Choose another difficulty level." />
                ) : (
                  <div className="space-y-3">
                    {filteredWs.map((w) => (
                      <div key={w.id} className="rounded-xl border border-[#E3EAF3] bg-white p-5 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-[#0012D8] font-semibold capitalize">
                            {w.category_name} · {w.difficulty} · {w.words.length} words
                          </p>
                          <h3 className="font-display text-base font-bold text-[#17243A] mt-0.5">{w.title}</h3>
                          {w.instructions && <p className="text-xs text-[#526075] mt-1 line-clamp-2">{w.instructions}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveWordSearch(w)}
                          className="px-4 py-2 rounded-lg text-[var(--family-contrast,#FFFFFF)] bg-[var(--family-color,#0012D8)] text-xs font-semibold hover:brightness-95 whitespace-nowrap"
                        >
                          Play Grid
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Individual & Family Leaderboards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-[var(--family-muted,#0012D8)]" />
                  <h2 className="font-display text-lg font-bold text-[#17243A]">Individual Leaderboard</h2>
                </div>
                {leaderboard.individuals.length === 0 ? (
                  <p className="text-sm text-[#526075]">Complete a game to claim the top spot.</p>
                ) : (
                  <div className="divide-y divide-[#E3EAF3]">
                    {leaderboard.individuals.slice(0, 8).map((row, idx) => (
                      <div key={row.user_id} className="py-2.5 flex items-center justify-between text-sm">
                        <div className="flex items-center gap-3">
                          <span className="font-mono tabular-nums text-xs font-bold text-[var(--family-muted,#0012D8)] w-6">#{idx + 1}</span>
                          <div>
                            <p className="font-semibold text-[#17243A]">{row.full_name}</p>
                            <p className="text-xs text-[#526075]">{row.family_name || 'Member'}</p>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums font-bold text-[var(--family-muted,#0012D8)]">{row.points} pts</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Gamepad2 className="h-5 w-5 text-[var(--family-muted,#0012D8)]" />
                  <h2 className="font-display text-lg font-bold text-[#17243A]">Family Standings</h2>
                </div>
                <div className="divide-y divide-[#E3EAF3]">
                  {familyStandings.map((fam, idx) => (
                    <div key={fam.id} className="py-2.5 flex items-center justify-between text-sm">
                      <div className="flex items-center gap-3">
                        <span className="font-mono tabular-nums text-xs font-bold text-[var(--family-muted,#0012D8)] w-6">#{idx + 1}</span>
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: fam.color_hex }}
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-[#17243A]">{fam.name}</span>
                      </div>
                      <span className="font-mono tabular-nums font-bold text-[#17243A]">{fam.total_points} pts</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {achievements.length > 0 && (
              <div className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-[var(--family-muted,#0012D8)]" />
                  <h2 className="font-display text-lg font-bold text-[#17243A]">Achievements</h2>
                </div>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {achievements.map((item) => (
                    <li key={item.id} className={`rounded-lg border p-4 ${item.earned ? 'border-[#9CC7A3] bg-[#F1FAF3]' : 'border-[#E3EAF3] bg-[#F9FBFD] opacity-80'}`}>
                      <p className="font-semibold text-[#17243A]">{item.earned ? '🏆 ' : ''}{item.name}</p>
                      <p className="mt-1 text-xs text-[#526075]">{item.description}</p>
                      <p className="mt-2 text-xs font-semibold text-[#0012D8]">{item.earned ? 'Earned' : `${item.points_threshold} points to unlock`}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </PageTransition>
  );
}


