import { api } from './api';
import type { PuzzleGame, WordSearchGame } from '../types';

export const gameService = {
  async listPuzzles(): Promise<PuzzleGame[]> {
    const { data } = await api.get('/games/puzzles/');
    return data;
  },
  async createPuzzle(payload: Record<string, unknown>) {
    const { data } = await api.post('/games/puzzles/', payload);
    return data;
  },
  async submitPuzzle(puzzleId: number, payload: { answers: Array<{ question_id: number; answer: string }>; elapsed_seconds: number; hints_used: number }) {
    const { data } = await api.post(`/games/puzzles/${puzzleId}/submit/`, payload);
    return data;
  },
  async listWordSearches(): Promise<WordSearchGame[]> {
    const { data } = await api.get('/games/word-searches/');
    return data;
  },
  async createWordSearch(payload: Record<string, unknown>) {
    const { data } = await api.post('/games/word-searches/', payload);
    return data;
  },
  async submitWordSearch(gameId: number, payload: { found_words: string[]; elapsed_seconds: number; hints_used: number }) {
    const { data } = await api.post(`/games/word-searches/${gameId}/submit/`, payload);
    return data;
  },
  async leaderboard() {
    const { data } = await api.get('/games/leaderboard/');
    return data;
  },
};
