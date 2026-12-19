import { api, unwrapList } from './api';
import type { PuzzleGame, WordSearchGame } from '../types';

export interface LeaderboardResponse {
  individuals: Array<{ user_id: number; full_name: string; family_name: string; family_color: string; points: number; games_played: number }>;
  history: Array<{ id: number; member_name: string; game_title: string; calculated_score: number; created_at: string }>;
}

export interface GameAttemptResult {
  score: number;
  correct: number;
  total: number;
  result_id: number;
  evaluation?: Array<{ question_id: number; correct: boolean }>;
  elapsed_seconds: number;
  points_awarded: number;
  previous_best_score: number;
  is_personal_best: boolean;
}

export interface GameSessionResponse {
  session_key: string;
  started_at: string;
  time_limit_seconds: number;
}

export const gameService = {
  async listPuzzles(): Promise<PuzzleGame[]> {
    const { data } = await api.get('/games/puzzles/');
    return unwrapList<PuzzleGame>(data);
  },
  async createPuzzle(payload: Record<string, unknown>) {
    const { data } = await api.post('/games/puzzles/', payload);
    return data;
  },
  async updatePuzzle(puzzleId: number, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/games/puzzles/${puzzleId}/`, payload);
    return data;
  },
  async startPuzzle(puzzleId: number): Promise<GameSessionResponse> {
    const { data } = await api.post(`/games/puzzles/${puzzleId}/start/`);
    return data;
  },
  async usePuzzleHint(puzzleId: number, sessionKey: string): Promise<{ hints_used: number }> {
    const { data } = await api.post(`/games/puzzles/${puzzleId}/use-hint/`, { session_key: sessionKey });
    return data;
  },
  async submitPuzzle(puzzleId: number, payload: { session_key: string; answers: Array<{ question_id: number; answer: string }> }): Promise<GameAttemptResult> {
    const { data } = await api.post(`/games/puzzles/${puzzleId}/submit/`, payload);
    return data;
  },
  async listWordSearches(): Promise<WordSearchGame[]> {
    const { data } = await api.get('/games/word-searches/');
    return unwrapList<WordSearchGame>(data);
  },
  async createWordSearch(payload: Record<string, unknown>) {
    const { data } = await api.post('/games/word-searches/', payload);
    return data;
  },
  async updateWordSearch(gameId: number, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/games/word-searches/${gameId}/`, payload);
    return data;
  },
  async startWordSearch(gameId: number): Promise<GameSessionResponse> {
    const { data } = await api.post(`/games/word-searches/${gameId}/start/`);
    return data;
  },
  async useWordSearchHint(gameId: number, sessionKey: string): Promise<{ hints_used: number }> {
    const { data } = await api.post(`/games/word-searches/${gameId}/use-hint/`, { session_key: sessionKey });
    return data;
  },
  async submitWordSearch(gameId: number, payload: { session_key: string; found_words: string[] }): Promise<GameAttemptResult> {
    const { data } = await api.post(`/games/word-searches/${gameId}/submit/`, payload);
    return data;
  },
  async leaderboard(): Promise<LeaderboardResponse> {
    const { data } = await api.get('/games/leaderboard/');
    const individualsRaw = Array.isArray(data?.individuals) ? data.individuals : (Array.isArray(data?.top_members) ? data.top_members : []);
    const historyRaw = Array.isArray(data?.history) ? data.history : (Array.isArray(data?.recent_results) ? data.recent_results : []);
    return {
      individuals: individualsRaw.map((r: any, idx: number) => ({
        user_id: Number(r.user_id ?? r.id ?? idx + 1),
        full_name: String(r.full_name ?? r.member_name ?? 'Member'),
        family_name: String(r.family_name ?? 'No family'),
        family_color: String(r.family_color ?? '#123B78'),
        points: Number(r.points ?? r.calculated_score ?? r.total_points ?? 0),
        games_played: Number(r.games_played ?? 0),
      })),
      history: historyRaw.map((r: any, idx: number) => ({
        id: Number(r.id ?? idx + 1),
        member_name: String(r.member_name ?? r.full_name ?? 'Member'),
        game_title: String(r.game_title ?? r.game_type ?? 'Game'),
        calculated_score: Number(r.calculated_score ?? r.score ?? 0),
        created_at: String(r.created_at ?? ''),
      })),
    };
  },
};
