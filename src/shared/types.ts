export type TeamId = 'red' | 'blue';

export type GameMode = 'multiplayer' | 'bot' | 'local';

export type BotDifficulty = 'santai' | 'kompetitif' | 'juara';

export type GamePhase =
  | 'lobby'
  | 'kickoff'
  | 'question'
  | 'resolving'
  | 'round_summary'
  | 'match_over';

export interface GrammarQuestion {
  id: number;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface PlayerInfo {
  id: string;
  name: string;
  team: TeamId;
  isHost: boolean;
  goals: number;
  attempts: number;
  connected: boolean;
}

export interface BallEvent {
  id: string;
  type: 'kickoff' | 'goal' | 'save' | 'miss';
  team: TeamId | null;
  shooterName?: string;
  optionIndex?: number;
  timestamp: number;
}

export interface AnswerAttempt {
  playerName: string;
  team: TeamId;
  optionIndex: number;
  correct: boolean;
  reactionMs: number;
}

export interface RoundResult {
  questionId: number;
  winnerTeam: TeamId | null;
  scorerName: string | null;
  reactionMs: number | null;
  correctIndex: number;
  explanation: string;
  redScoreAfter: number;
  blueScoreAfter: number;
  outcome: 'goal' | 'miss' | 'timeout' | 'both_missed';
  attempts: AnswerAttempt[];
}

export interface MatchSettings {
  questionCount: number;
  timePerQuestionSec: number;
  shuffleQuestions: boolean;
}

export interface RoomState {
  roomCode: string;
  phase: GamePhase;
  players: PlayerInfo[];
  redScore: number;
  blueScore: number;
  currentQuestionIndex: number;
  totalQuestions: number;
  questionIds: number[];
  questionStartedAt: number | null;
  questionDurationMs: number;
  lockedTeams: TeamId[];
  wrongOptions: Record<TeamId, number[]>;
  cooldownUntil: Record<TeamId, number>;
  lastBallEvent: BallEvent | null;
  lastRoundResult: RoundResult | null;
  roundHistory: RoundResult[];
  matchSettings: MatchSettings;
  serverNow: number;
}

export type ClientMessage =
  | {
      type: 'arena:enter';
      playerName?: string;
      team?: TeamId;
    }
  | {
      type: 'arena:rejoin';
      playerId: string;
    }
  | {
      type: 'player:switch_team';
      team: TeamId;
    }
  | {
      type: 'match:answer';
      questionId: number;
      optionIndex: number;
      team?: TeamId;
    }
  | {
      type: 'match:next';
    }
  | {
      type: 'match:restart';
    }
  | {
      type: 'cheer:send';
      message: string;
    };

export type ServerMessage =
  | {
      type: 'session:joined';
      playerId: string;
      state: RoomState;
    }
  | {
      type: 'room:state';
      state: RoomState;
    }
  | {
      type: 'cheer:received';
      id: string;
      playerName: string;
      team: TeamId;
      message: string;
    }
  | {
      type: 'error';
      message: string;
    };
