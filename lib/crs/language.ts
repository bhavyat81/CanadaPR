import type { AbilityScores, LanguageProfile, LanguageTest } from './types';

type Ability = keyof AbilityScores;

const IELTS_MIN: Record<Ability, Array<[number, number]>> = {
  speaking: [[10, 7.5], [9, 7], [8, 6.5], [7, 6], [6, 5.5], [5, 5], [4, 4]],
  listening: [[10, 8.5], [9, 8], [8, 7.5], [7, 6], [6, 5.5], [5, 5], [4, 4.5]],
  reading: [[10, 8], [9, 7], [8, 6.5], [7, 6], [6, 5], [5, 4], [4, 3.5]],
  writing: [[10, 7.5], [9, 7], [8, 6.5], [7, 6], [6, 5.5], [5, 5], [4, 4]],
};

const PTE_MIN: Record<Ability, Array<[number, number]>> = {
  speaking: [[10, 89], [9, 84], [8, 76], [7, 68], [6, 59], [5, 51], [4, 42]],
  listening: [[10, 89], [9, 82], [8, 71], [7, 60], [6, 50], [5, 39], [4, 28]],
  reading: [[10, 88], [9, 78], [8, 69], [7, 60], [6, 51], [5, 42], [4, 33]],
  writing: [[10, 90], [9, 88], [8, 79], [7, 69], [6, 60], [5, 51], [4, 41]],
};

const TEF_MIN: Record<Ability, Array<[number, number]>> = {
  speaking: [[10, 393], [9, 371], [8, 349], [7, 310], [6, 271], [5, 226], [4, 181]],
  listening: [[10, 316], [9, 298], [8, 280], [7, 249], [6, 217], [5, 181], [4, 145]],
  reading: [[10, 263], [9, 248], [8, 233], [7, 207], [6, 181], [5, 151], [4, 121]],
  writing: [[10, 393], [9, 371], [8, 349], [7, 310], [6, 271], [5, 226], [4, 181]],
};

const TCF_MIN: Record<Ability, Array<[number, number]>> = {
  speaking: [[10, 16], [9, 14], [8, 12], [7, 10], [6, 7], [5, 6], [4, 4]],
  listening: [[10, 549], [9, 523], [8, 503], [7, 458], [6, 398], [5, 369], [4, 331]],
  reading: [[10, 549], [9, 524], [8, 499], [7, 453], [6, 406], [5, 375], [4, 342]],
  writing: [[10, 16], [9, 14], [8, 12], [7, 10], [6, 7], [5, 6], [4, 4]],
};

function clbFromThresholds(score: number, thresholds: Array<[number, number]>): number {
  for (const [clb, min] of thresholds) {
    if (score >= min) return clb;
  }
  return 0;
}

export function scoreToClb(test: LanguageTest, ability: Ability, score: number): number {
  if (!Number.isFinite(score) || score <= 0) return 0;
  if (test === 'CLB' || test === 'CELPIP') {
    return Math.max(0, Math.min(12, Math.floor(score)));
  }
  if (test === 'IELTS') return clbFromThresholds(score, IELTS_MIN[ability]);
  if (test === 'PTE') return clbFromThresholds(score, PTE_MIN[ability]);
  if (test === 'TEF') return clbFromThresholds(score, TEF_MIN[ability]);
  return clbFromThresholds(score, TCF_MIN[ability]);
}

export function profileToClb(profile: LanguageProfile): AbilityScores {
  return {
    speaking: scoreToClb(profile.test, 'speaking', profile.scores.speaking),
    listening: scoreToClb(profile.test, 'listening', profile.scores.listening),
    reading: scoreToClb(profile.test, 'reading', profile.scores.reading),
    writing: scoreToClb(profile.test, 'writing', profile.scores.writing),
  };
}

export function minClb(scores: AbilityScores): number {
  return Math.min(scores.speaking, scores.listening, scores.reading, scores.writing);
}

export function allAtLeast(scores: AbilityScores, level: number): boolean {
  return minClb(scores) >= level;
}

export const TEST_OPTIONS: Record<'english' | 'french', { value: LanguageTest; label: string }[]> = {
  english: [
    { value: 'IELTS', label: 'IELTS General Training' },
    { value: 'CELPIP', label: 'CELPIP-General' },
    { value: 'PTE', label: 'PTE Core' },
    { value: 'CLB', label: 'I already know my CLB levels' },
  ],
  french: [
    { value: 'TEF', label: 'TEF Canada (ancien score)' },
    { value: 'TCF', label: 'TCF Canada' },
    { value: 'CLB', label: 'I already know my NCLC levels' },
  ],
};

export function emptyScores(): AbilityScores {
  return { speaking: 0, listening: 0, reading: 0, writing: 0 };
}
