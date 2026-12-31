import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { HelpCircle, Pause, Play, RotateCcw, Trophy } from 'lucide-react';
import { gameService } from '../../services/game.service';
import type { GameAttemptResult } from '../../services/game.service';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../services/api';
import type { PuzzleGame } from '../../types';

function playTone(freq: number, duration = 0.08) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // ignore audio errors
  }
}

export function PuzzleBoard({
  puzzle,
  onExit,
  onCompleted,
}: {
  puzzle: PuzzleGame;
  onExit: () => void;
  onCompleted: () => void;
}) {
  const { showToast } = useToast();
  const [phase, setPhase] = useState<'PLAYING' | 'PAUSED' | 'COMPLETED'>('PLAYING');
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [revealedHints, setRevealedHints] = useState<Record<number, boolean>>({});
  const [sessionKey, setSessionKey] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<GameAttemptResult | null>(null);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    let active = true;
    gameService.startPuzzle(puzzle.id)
      .then((session) => { if (active) setSessionKey(session.session_key); })
      .catch((err) => showToast(extractApiError(err), 'error'));
    return () => { active = false; };
  }, [puzzle.id, showToast]);

  const handleRestart = () => {
    setAnswers({});
    setRevealedHints({});
    setElapsed(0);
    setResult(null);
    setPhase('PLAYING');
    setSessionKey('');
    gameService.startPuzzle(puzzle.id)
      .then((session) => setSessionKey(session.session_key))
      .catch((err) => showToast(extractApiError(err), 'error'));
  };

  const revealHint = async (qid: number) => {
    if (revealedHints[qid]) return;
    if (!sessionKey) {
      showToast('Starting your game session. Try the hint again in a moment.', 'error');
      return;
    }
    try {
      await gameService.usePuzzleHint(puzzle.id, sessionKey);
      setRevealedHints((prev) => ({ ...prev, [qid]: true }));
      playTone(520, 0.06);
    } catch (err) {
      showToast(extractApiError(err), 'error');
    }
  };

  const handleSubmit = async () => {
    if (!sessionKey) {
      showToast('Starting your game session. Try again in a moment.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await gameService.submitPuzzle(puzzle.id, {
        session_key: sessionKey,
        answers: puzzle.questions.map((q) => ({ question_id: q.id, answer: (answers[q.id] || '').trim() })),
      });
      setResult(res);
      setPhase('COMPLETED');
      playTone(660, 0.14);
      onCompleted();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = puzzle.questions.filter((q) => (answers[q.id] || '').trim().length > 0).length;

  return (
    <div className="rounded-2xl border border-[#E2E5F2] bg-white p-6 sm:p-8 space-y-6 shadow-[0_8px_24px_-16px_rgba(11,16,46,0.12)]">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2E5F2]">
        <div>
          <p className="text-xs font-semibold text-[#0012D8] capitalize">
            {puzzle.category_name} · {puzzle.difficulty}
          </p>
          <h2 className="font-display text-xl font-bold text-[#17243A]">{puzzle.title}</h2>
          {puzzle.instructions && <p className="text-xs text-[#526075] mt-1 max-w-xl">{puzzle.instructions}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
          <span className="px-3 py-1.5 rounded-lg bg-[#F5F8FC] border border-[#E3EAF3] text-[#17243A]">
            Progress: {answeredCount}/{puzzle.questions.length}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-[#F5F8FC] border border-[#E3EAF3] text-[#0012D8] font-semibold">
            {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
          </span>
          {phase !== 'COMPLETED' && (
            <button
              type="button"
              onClick={() => setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E3EAF3] font-sans font-semibold text-[#17243A] hover:bg-[#F5F8FC]"
            >
              {phase === 'PLAYING' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {phase === 'PLAYING' ? 'Pause' : 'Resume'}
            </button>
          )}
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E3EAF3] font-sans font-semibold text-[#17243A] hover:bg-[#F5F8FC]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 rounded-lg text-xs font-sans font-semibold text-[#526075] hover:text-[#0012D8]"
          >
            Back to Games
          </button>
        </div>
      </div>

      {phase === 'PAUSED' ? (
        <div className="py-16 text-center space-y-4">
          <p className="font-display text-xl font-bold text-[#17243A]">Puzzle Paused</p>
          <button
            type="button"
            onClick={() => setPhase('PLAYING')}
            className="px-5 py-2.5 rounded-lg bg-[#0012D8] text-white text-sm font-semibold"
          >
            Resume Puzzle
          </button>
        </div>
      ) : phase === 'COMPLETED' && result ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="py-8 text-center space-y-5"
        >
          <Trophy className="h-12 w-12 text-[#0012D8] mx-auto" />
          <div>
            <h3 className="font-display text-2xl font-extrabold text-[#17243A]">Puzzle Completed</h3>
            <p className="text-sm text-[#526075] mt-1">
              Verified Score: <span className="font-mono font-bold text-[#0012D8]">{result.score} pts</span> ·{' '}
              <span className="tabular-nums">{result.correct}/{result.total}</span> correct
              {result.is_personal_best && <span className="ml-2 font-semibold text-emerald-700">New personal best · +{result.points_awarded} pts</span>}
            </p>
          </div>
          <div className="max-w-md mx-auto text-left space-y-2">
            {puzzle.questions.map((q, idx) => {
              const ok = (result.evaluation || []).find((e) => e.question_id === q.id)?.correct;
              return (
                <div
                  key={q.id}
                  className={`rounded-lg border px-4 py-2.5 text-xs flex items-center justify-between ${
                    ok ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-red-200 bg-red-50 text-red-900'
                  }`}
                >
                  <span>Q{idx + 1}: {q.scripture_reference || 'Scripture Clue'}</span>
                  <span className="font-semibold">{ok ? 'Correct' : 'Incorrect'}</span>
                </div>
              );
            })}
          </div>
          <div className="flex justify-center gap-3 pt-2">
            <button type="button" onClick={handleRestart} className="px-5 py-2.5 rounded-lg bg-[#0012D8] text-white text-sm font-semibold">
              Play Again
            </button>
            <button type="button" onClick={onExit} className="px-5 py-2.5 rounded-lg border border-[#E3EAF3] text-sm font-semibold">
              All Games
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-6">
          {puzzle.questions.map((q, idx) => {
            const val = (answers[q.id] || '').toUpperCase();
            return (
              <div key={q.id} className="rounded-xl border border-[#E3EAF3] bg-[#F5F8FC] p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#0012D8]">
                      Clue {idx + 1} · {q.answer_length} letters {q.scripture_reference ? `· ${q.scripture_reference}` : ''}
                    </p>
                    <p className="text-base font-semibold text-[#17243A] mt-1">{q.prompt}</p>
                  </div>
                  {q.hint && (
                    <button
                      type="button"
                      onClick={() => void revealHint(q.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E3EAF3] bg-white text-xs font-semibold text-[#0012D8] shrink-0"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      Hint (-5 pts)
                    </button>
                  )}
                </div>

                {revealedHints[q.id] && (
                  <p className="text-xs text-[#0012D8] bg-white rounded-lg border border-[#E3EAF3] px-3.5 py-2">
                    Hint: {q.hint}
                  </p>
                )}

                {/* Visual Letter Tiles Preview */}
                <div className="flex flex-wrap gap-1.5" aria-hidden="true">
                  {Array.from({ length: q.answer_length }).map((_, tileIdx) => {
                    const ch = val[tileIdx] || '';
                    return (
                      <motion.div
                        key={tileIdx}
                        animate={ch ? { scale: [0.92, 1] } : undefined}
                        transition={{ duration: 0.14 }}
                        className={`h-10 w-9 rounded-md border flex items-center justify-center font-mono text-base font-bold ${
                          ch
                            ? 'border-[#0012D8] bg-[#0012D8] text-white'
                            : 'border-[#E3EAF3] bg-white text-[#526075]'
                        }`}
                      >
                        {ch}
                      </motion.div>
                    );
                  })}
                </div>

                <input
                  type="text"
                  maxLength={q.answer_length + 4}
                  value={answers[q.id] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value.toUpperCase() }))}
                  placeholder={`Type ${q.answer_length}-letter answer...`}
                  aria-label={`Answer for clue ${idx + 1}`}
                  className="w-full sm:w-80 rounded-lg border border-[#E3EAF3] bg-white px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider"
                />
              </div>
            );
          })}

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="px-6 py-3 rounded-lg bg-[#0012D8] text-white text-sm font-semibold hover:bg-[#0106B7] disabled:opacity-60"
            >
              {submitting ? 'Validating Score...' : 'Submit Puzzle Answers'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
