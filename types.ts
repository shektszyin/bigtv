
export type Language = 'en' | 'zh';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface Word {
  en: string;
  zh: string;
}

export interface WordPack {
  id: string;
  name: { en: string; zh: string };
  words: Word[];
  color: string;
  icon: string;
}

export interface Team {
  id: number;
  name: string;
  score: number;
}

export interface GameSettings {
  teamCount: number;
  roundsPerTeam: number;
  secondsPerRound: number;
  difficulty: Difficulty;
  selectedPacks: string[];
  language: Language;
  vibration: boolean;
}

export interface RoundResult {
  teamId: number;
  roundNumber: number;
  correctWords: Word[];
  skippedWords: Word[];
  score: number;
}

export enum GameScreen {
  Home,
  Setup,
  WordPacks,
  LoadingAI,
  PrepareRound,
  Countdown,
  ActiveGame,
  RoundSummary,
  Scoreboard,
  GameOver
}
