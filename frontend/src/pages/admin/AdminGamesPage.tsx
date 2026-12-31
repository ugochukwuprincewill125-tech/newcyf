import React, { useEffect, useState } from 'react';
import { Gamepad2, Pencil } from 'lucide-react';
import { AdminField, AdminFormActions, AdminPageHeader, AdminTable, adminInputClass } from '../../components/admin/AdminUI';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { gameService } from '../../services/game.service';
import { extractApiError } from '../../services/api';
import type { PuzzleGame, WordSearchGame } from '../../types';

type GameRow =
  | { kind: 'puzzle'; game: PuzzleGame }
  | { kind: 'word_search'; game: WordSearchGame };

interface GameFormState {
  kind: 'puzzle' | 'word_search';
  id: number;
  title: string;
  instructions: string;
  difficulty: 'easy' | 'medium' | 'hard';
  is_published: boolean;
}

function toFormState(row: GameRow): GameFormState {
  return {
    kind: row.kind,
    id: row.game.id,
    title: row.game.title,
    instructions: row.game.instructions || '',
    difficulty: row.game.difficulty,
    is_published: Boolean(row.game.is_published),
  };
}

export function AdminGamesPage() {
  const [rows, setRows] = useState<GameRow[]>([]);
  const [editing, setEditing] = useState<GameFormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [puzzles, wordSearches] = await Promise.all([
        gameService.listPuzzles(),
        gameService.listWordSearches(),
      ]);
      setRows([
        ...puzzles.map((game): GameRow => ({ kind: 'puzzle', game })),
        ...wordSearches.map((game): GameRow => ({ kind: 'word_search', game })),
      ]);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load games.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      const payload = {
        title: editing.title,
        instructions: editing.instructions,
        difficulty: editing.difficulty,
        is_published: editing.is_published,
      };
      if (editing.kind === 'puzzle') {
        await gameService.updatePuzzle(editing.id, payload);
      } else {
        await gameService.updateWordSearch(editing.id, payload);
      }
      setEditing(null);
      await load();
    } catch (err) {
      showSaveError(err);
    } finally {
      setBusy(false);
    }
  };

  const showSaveError = (err: unknown) => setError(extractApiError(err, 'Unable to save game.'));

  return (
    <PageTransition>
      <div className="space-y-6">
        <AdminPageHeader
          title="Games"
          description="Edit game instructions, difficulty, and publishing so members know how to play each challenge."
        />

        {editing && (
          <form onSubmit={save} className="space-y-4 rounded-2xl border border-[#E2E5F2] bg-white p-5">
            <h2 className="font-display text-lg font-bold text-[#0B102E]">Edit Game</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AdminField label="Title">
                <input
                  className={adminInputClass}
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  required
                />
              </AdminField>
              <AdminField label="Difficulty">
                <select
                  className={adminInputClass}
                  value={editing.difficulty}
                  onChange={(e) => setEditing({ ...editing, difficulty: e.target.value as GameFormState['difficulty'] })}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </AdminField>
            </div>
            <AdminField label="Instructions">
              <textarea
                className={adminInputClass}
                rows={3}
                value={editing.instructions}
                onChange={(e) => setEditing({ ...editing, instructions: e.target.value })}
              />
            </AdminField>
            <label className="flex items-center gap-2 text-sm font-semibold text-[#0B102E]">
              <input
                type="checkbox"
                checked={editing.is_published}
                onChange={(e) => setEditing({ ...editing, is_published: e.target.checked })}
              />
              Published for members
            </label>
            <AdminFormActions onCancel={() => setEditing(null)} busy={busy} />
          </form>
        )}

        {error && <ErrorState message={error} onRetry={() => void load()} />}

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <AdminTable
            columns={['Game', 'Type', 'Difficulty', 'Instructions', 'Published', 'Actions']}
            empty="No games have been created yet."
            minWidth="820px"
          >
            {rows.map((row) => {
              const game = row.game;
              return (
                <tr key={`${row.kind}-${game.id}`}>
                  <td className="px-4 py-3 font-semibold text-[#0B102E]">{game.title}</td>
                  <td className="px-4 py-3 text-[#475569]">{row.kind === 'puzzle' ? 'Puzzle' : 'Word Search'}</td>
                  <td className="px-4 py-3 capitalize text-[#475569]">{game.difficulty}</td>
                  <td className="max-w-md px-4 py-3 text-xs text-[#475569]">{game.instructions || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      game.is_published ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {game.is_published ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setEditing(toFormState(row))}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs font-semibold text-[#0012D8]"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                  </td>
                </tr>
              );
            })}
          </AdminTable>
        )}

        <p className="flex items-center gap-2 text-xs text-[#475569]">
          <Gamepad2 className="h-4 w-4" />
          Game scores are always calculated by the server from a started game session.
        </p>
      </div>
    </PageTransition>
  );
}
