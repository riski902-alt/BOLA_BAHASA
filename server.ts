import express from 'express';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { GRAMMAR_QUESTIONS } from './src/shared/questions.ts';
import type {
  AnswerAttempt,
  BallEvent,
  ClientMessage,
  MatchSettings,
  PlayerInfo,
  RoomState,
  RoundResult,
  ServerMessage,
  TeamId,
} from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const BALL_FLIGHT_ADVANCE_MS = 260;

const DEFAULT_SETTINGS: MatchSettings = {
  questionCount: GRAMMAR_QUESTIONS.length,
  timePerQuestionSec: 0,
  shuffleQuestions: false,
};

interface SharedArena {
  state: RoomState;
  sockets: Map<string, WebSocket>;
  advanceTimer: ReturnType<typeof setTimeout> | null;
  currentAttempts: AnswerAttempt[];
  resetTimer: ReturnType<typeof setTimeout> | null;
}

function generateId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

function createInitialArena(): SharedArena {
  const questionIds = GRAMMAR_QUESTIONS.map((q) => q.id);
  return {
    state: {
      roomCode: 'ARENA',
      phase: 'lobby',
      players: [],
      redScore: 0,
      blueScore: 0,
      currentQuestionIndex: 0,
      totalQuestions: questionIds.length,
      questionIds,
      questionStartedAt: null,
      questionDurationMs: 0,
      lockedTeams: [],
      wrongOptions: { red: [], blue: [] },
      cooldownUntil: { red: 0, blue: 0 },
      lastBallEvent: null,
      lastRoundResult: null,
      roundHistory: [],
      matchSettings: { ...DEFAULT_SETTINGS },
      serverNow: Date.now(),
    },
    sockets: new Map(),
    advanceTimer: null,
    currentAttempts: [],
    resetTimer: null,
  };
}

let arena = createInitialArena();

function clearArenaTimers(): void {
  if (arena.advanceTimer) {
    clearTimeout(arena.advanceTimer);
    arena.advanceTimer = null;
  }
}

function sendTo(ws: WebSocket, message: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function broadcastArenaState(): void {
  arena.state.serverNow = Date.now();
  const payload: ServerMessage = {
    type: 'room:state',
    state: arena.state,
  };
  const serialized = JSON.stringify(payload);
  for (const ws of arena.sockets.values()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    }
  }
}

function broadcastMessage(message: ServerMessage): void {
  const serialized = JSON.stringify(message);
  for (const ws of arena.sockets.values()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    }
  }
}

function pickBalancedTeam(players: PlayerInfo[]): TeamId | null {
  const redConnected = players.some((p) => p.team === 'red' && p.connected);
  const blueConnected = players.some((p) => p.team === 'blue' && p.connected);
  if (!redConnected) return 'red';
  if (!blueConnected) return 'blue';
  return null;
}

function startQuestionImmediately(withKickoffBall = false): void {
  clearArenaTimers();
  arena.currentAttempts = [];
  arena.state.phase = 'question';
  arena.state.lockedTeams = [];
  arena.state.wrongOptions = { red: [], blue: [] };
  arena.state.cooldownUntil = { red: 0, blue: 0 };
  arena.state.questionStartedAt = Date.now();
  arena.state.questionDurationMs = 0;
  if (withKickoffBall) {
    arena.state.lastBallEvent = {
      id: generateId('ball'),
      type: 'kickoff',
      team: null,
      timestamp: Date.now(),
    };
  }
  broadcastArenaState();
}

function advanceAfterBallFlight(): void {
  clearArenaTimers();
  const nextIndex = arena.state.currentQuestionIndex + 1;
  if (nextIndex >= arena.state.totalQuestions) {
    arena.state.phase = 'match_over';
    broadcastArenaState();
  } else {
    arena.state.currentQuestionIndex = nextIndex;
    startQuestionImmediately(false);
  }
}

function handleAnswerSubmission(
  player: PlayerInfo,
  questionId: number,
  optionIndex: number,
  requestedTeam?: TeamId,
): void {
  if (arena.state.phase !== 'question') {
    return;
  }
  const activeQId = arena.state.questionIds[arena.state.currentQuestionIndex];
  if (questionId !== activeQId) {
    return;
  }

  let shootingTeam: TeamId = player.team;
  if (requestedTeam && requestedTeam !== player.team) {
    const hasOnlineOnRequested = arena.state.players.some(
      (p) => p.team === requestedTeam && p.connected,
    );
    if (!hasOnlineOnRequested) {
      shootingTeam = requestedTeam;
    }
  }

  // Each team can answer once per question (both teams can submit simultaneously)
  if (arena.state.lockedTeams.includes(shootingTeam)) {
    return;
  }

  const question = GRAMMAR_QUESTIONS.find((q) => q.id === activeQId);
  if (!question) {
    return;
  }

  const now = Date.now();
  const reactionMs = arena.state.questionStartedAt
    ? Math.max(100, now - arena.state.questionStartedAt)
    : 0;
  const isCorrect = optionIndex === question.correctIndex;
  const shooterLabel =
    shootingTeam === player.team
      ? player.name
      : shootingTeam === 'red'
        ? 'Tim Nexus'
        : 'Tim Genius';

  if (shootingTeam === player.team) {
    player.attempts += 1;
  }

  const attempt: AnswerAttempt = {
    playerName: shooterLabel,
    team: shootingTeam,
    optionIndex,
    correct: isCorrect,
    reactionMs,
  };
  arena.currentAttempts.push(attempt);

  if (isCorrect) {
    if (shootingTeam === player.team) {
      player.goals += 1;
    }
    if (shootingTeam === 'red') {
      arena.state.redScore += 1;
    } else {
      arena.state.blueScore += 1;
    }

    const ballEvent: BallEvent = {
      id: generateId('ball'),
      type: 'goal',
      team: shootingTeam,
      shooterName: shooterLabel,
      optionIndex,
      timestamp: now,
    };
    arena.state.lastBallEvent = ballEvent;

    const result: RoundResult = {
      questionId: question.id,
      winnerTeam: shootingTeam,
      scorerName: shooterLabel,
      reactionMs,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      redScoreAfter: arena.state.redScore,
      blueScoreAfter: arena.state.blueScore,
      outcome: 'goal',
      attempts: [...arena.currentAttempts],
    };

    arena.state.lastRoundResult = result;
    arena.state.roundHistory.push(result);
    arena.state.phase = 'resolving';
    broadcastArenaState();

    arena.advanceTimer = setTimeout(() => {
      advanceAfterBallFlight();
    }, BALL_FLIGHT_ADVANCE_MS);
    return;
  }

  // Wrong answer: record wrong option & lock only this team, letting the other team answer simultaneously
  arena.state.lockedTeams = [...arena.state.lockedTeams, shootingTeam];
  arena.state.wrongOptions = {
    ...arena.state.wrongOptions,
    [shootingTeam]: [optionIndex],
  };

  arena.state.lastBallEvent = {
    id: generateId('ball'),
    type: Math.random() > 0.35 ? 'save' : 'miss',
    team: shootingTeam,
    shooterName: shooterLabel,
    optionIndex,
    timestamp: now,
  };

  const bothAnswered = arena.state.lockedTeams.length >= 2;
  if (bothAnswered) {
    const result: RoundResult = {
      questionId: question.id,
      winnerTeam: null,
      scorerName: null,
      reactionMs: null,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      redScoreAfter: arena.state.redScore,
      blueScoreAfter: arena.state.blueScore,
      outcome: 'both_missed',
      attempts: [...arena.currentAttempts],
    };
    arena.state.lastRoundResult = result;
    arena.state.roundHistory.push(result);
    arena.state.phase = 'resolving';
    broadcastArenaState();

    arena.advanceTimer = setTimeout(() => {
      advanceAfterBallFlight();
    }, BALL_FLIGHT_ADVANCE_MS);
  } else {
    broadcastArenaState();
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      players: arena.state.players.filter((p) => p.connected).length,
      phase: arena.state.phase,
    });
  });

  const server = createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let boundPlayerId: string | null = null;

    ws.on('message', (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientMessage;
      } catch {
        sendTo(ws, { type: 'error', message: 'Format pesan tidak valid.' });
        return;
      }

      if (msg.type === 'arena:enter') {
        if (arena.resetTimer) {
          clearTimeout(arena.resetTimer);
          arena.resetTimer = null;
        }

        const activePlayers = arena.state.players.filter((p) => p.connected);
        if (activePlayers.length >= 2) {
          sendTo(ws, {
            type: 'error',
            message:
              'Permainan penuh. Gim ini hanya untuk 2 pemain (Tim Nexus & Tim Genius).',
          });
          return;
        }

        const assignedTeam = pickBalancedTeam(arena.state.players);
        if (!assignedTeam) {
          sendTo(ws, {
            type: 'error',
            message:
              'Permainan penuh. Gim ini hanya untuk 2 pemain (Tim Nexus & Tim Genius).',
          });
          return;
        }

        const playerId = generateId('plr');
        const defaultName =
          assignedTeam === 'red' ? 'Pemain Tim Nexus' : 'Pemain Tim Genius';
        const cleanName = msg.playerName?.trim().slice(0, 24) || defaultName;
        const hasHost = activePlayers.some((p) => p.isHost);

        arena.state.players = activePlayers;

        const newPlayer: PlayerInfo = {
          id: playerId,
          name: cleanName,
          team: assignedTeam,
          isHost: !hasHost,
          goals: 0,
          attempts: 0,
          connected: true,
        };

        arena.state.players.push(newPlayer);
        arena.sockets.set(playerId, ws);
        boundPlayerId = playerId;

        sendTo(ws, {
          type: 'session:joined',
          playerId,
          state: arena.state,
        });

        if (arena.state.phase === 'lobby') {
          startQuestionImmediately(true);
        } else {
          broadcastArenaState();
        }
        return;
      }

      if (msg.type === 'arena:rejoin') {
        if (arena.resetTimer) {
          clearTimeout(arena.resetTimer);
          arena.resetTimer = null;
        }
        const activePlayers = arena.state.players.filter((p) => p.connected);
        const existing = arena.state.players.find((p) => p.id === msg.playerId);

        if (existing && (existing.connected || activePlayers.length < 2)) {
          existing.connected = true;
          arena.sockets.set(msg.playerId, ws);
          boundPlayerId = msg.playerId;
          sendTo(ws, {
            type: 'session:joined',
            playerId: msg.playerId,
            state: arena.state,
          });
          if (arena.state.phase === 'lobby') {
            startQuestionImmediately(true);
          } else {
            broadcastArenaState();
          }
          return;
        }

        if (activePlayers.length >= 2) {
          sendTo(ws, {
            type: 'error',
            message:
              'Permainan penuh. Gim ini hanya untuk 2 pemain (Tim Nexus & Tim Genius).',
          });
          return;
        }

        const assignedTeam = pickBalancedTeam(arena.state.players);
        if (!assignedTeam) {
          sendTo(ws, {
            type: 'error',
            message:
              'Permainan penuh. Gim ini hanya untuk 2 pemain (Tim Nexus & Tim Genius).',
          });
          return;
        }

        arena.state.players = activePlayers;
        const freshPlayer: PlayerInfo = {
          id: msg.playerId,
          name:
            assignedTeam === 'red' ? 'Pemain Tim Nexus' : 'Pemain Tim Genius',
          team: assignedTeam,
          isHost: !activePlayers.some((p) => p.isHost),
          goals: 0,
          attempts: 0,
          connected: true,
        };
        arena.state.players.push(freshPlayer);
        arena.sockets.set(msg.playerId, ws);
        boundPlayerId = msg.playerId;

        sendTo(ws, {
          type: 'session:joined',
          playerId: msg.playerId,
          state: arena.state,
        });
        if (arena.state.phase === 'lobby') {
          startQuestionImmediately(true);
        } else {
          broadcastArenaState();
        }
        return;
      }

      if (!boundPlayerId) {
        return;
      }
      const player = arena.state.players.find((p) => p.id === boundPlayerId);
      if (!player) {
        return;
      }

      if (msg.type === 'player:switch_team') {
        const targetOccupied = arena.state.players.some(
          (p) => p.connected && p.team === msg.team && p.id !== player.id,
        );
        if (!targetOccupied) {
          player.team = msg.team;
          player.name =
            msg.team === 'red' ? 'Pemain Tim Nexus' : 'Pemain Tim Genius';
          broadcastArenaState();
        }
        return;
      }

      if (msg.type === 'match:answer') {
        handleAnswerSubmission(
          player,
          msg.questionId,
          msg.optionIndex,
          msg.team,
        );
        return;
      }

      if (msg.type === 'match:next') {
        if (arena.state.phase === 'resolving') {
          advanceAfterBallFlight();
        }
        return;
      }

      if (msg.type === 'match:restart') {
        clearArenaTimers();
        arena.state.redScore = 0;
        arena.state.blueScore = 0;
        arena.state.currentQuestionIndex = 0;
        arena.state.roundHistory = [];
        arena.state.lastRoundResult = null;
        arena.state.lastBallEvent = null;
        arena.state.lockedTeams = [];
        arena.state.wrongOptions = { red: [], blue: [] };
        arena.state.cooldownUntil = { red: 0, blue: 0 };
        for (const p of arena.state.players) {
          p.goals = 0;
          p.attempts = 0;
        }
        startQuestionImmediately(true);
        return;
      }

      if (msg.type === 'cheer:send') {
        const cleanMsg = msg.message.trim().slice(0, 60);
        if (!cleanMsg) {
          return;
        }
        broadcastMessage({
          type: 'cheer:received',
          id: generateId('chr'),
          playerName: player.name,
          team: player.team,
          message: cleanMsg,
        });
      }
    });

    ws.on('close', () => {
      if (!boundPlayerId) {
        return;
      }
      arena.sockets.delete(boundPlayerId);
      const player = arena.state.players.find((p) => p.id === boundPlayerId);
      if (player) {
        player.connected = false;
        if (player.isHost) {
          const nextHost = arena.state.players.find((p) => p.connected);
          if (nextHost) {
            player.isHost = false;
            nextHost.isHost = true;
          }
        }
      }
      broadcastArenaState();

      const anyConnected = arena.state.players.some((p) => p.connected);
      if (!anyConnected) {
        arena.resetTimer = setTimeout(() => {
          clearArenaTimers();
          arena = createInitialArena();
        }, 2 * 60 * 1000);
      }
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Gol Tata Bahasa server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
