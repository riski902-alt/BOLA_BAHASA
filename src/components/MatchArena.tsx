import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Music,
  RotateCcw,
  Send,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GRAMMAR_QUESTIONS } from '../shared/questions';
import type { RoomState, TeamId } from '../shared/types';
import type { CheerToast } from '../hooks/useMultiplayerRoom';
import { soundEngine } from '../utils/soundEngine';
import { MatchScoreboardBar } from './MatchScoreboardBar';
import { SoccerPitchCanvas } from './SoccerPitchCanvas';

interface MatchArenaProps {
  roomState: RoomState;
  playerId: string;
  connectionStatus: 'connecting' | 'connected' | 'disconnected';
  serverOffsetMs?: number;
  cheers?: CheerToast[];
  muted: boolean;
  onToggleMute: () => void;
  onSwitchTeam: (team: TeamId) => void;
  onSubmitAnswer: (questionId: number, optionIndex: number, team?: TeamId) => void;
  onNextQuestion: () => void;
  onRestart: () => void;
  onSendCheer: (message: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const QUICK_CHEERS = ['Golll!', 'Ayo Nexus!', 'Ayo Genius!', 'Mantap!'];

export function MatchArena({
  roomState,
  playerId,
  connectionStatus,
  cheers = [],
  muted,
  onToggleMute,
  onSwitchTeam,
  onSubmitAnswer,
  onRestart,
  onSendCheer,
}: MatchArenaProps) {
  const lastSoundBallIdRef = useRef<string | null>(null);
  const lastPhaseRef = useRef<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ team: TeamId; qId: number; ts: number } | null>(
    null,
  );

  const [musicOn, setMusicOn] = useState(true);
  const [screenFlash, setScreenFlash] = useState<{
    id: string;
    kind: 'correct' | 'wrong';
    label: string;
  } | null>(null);

  const currentPlayer = useMemo(
    () => roomState.players.find((p) => p.id === playerId) ?? roomState.players[0],
    [roomState.players, playerId],
  );

  const redOnlinePlayer = useMemo(
    () => roomState.players.find((p) => p.team === 'red' && p.connected),
    [roomState.players],
  );
  const blueOnlinePlayer = useMemo(
    () => roomState.players.find((p) => p.team === 'blue' && p.connected),
    [roomState.players],
  );

  const bothOnline = Boolean(redOnlinePlayer && blueOnlinePlayer);
  const canControlRed = !bothOnline || currentPlayer?.team === 'red';
  const canControlBlue = !bothOnline || currentPlayer?.team === 'blue';

  const activeQuestionId =
    roomState.questionIds[roomState.currentQuestionIndex] ??
    GRAMMAR_QUESTIONS[0].id;
  const activeQuestion =
    GRAMMAR_QUESTIONS.find((q) => q.id === activeQuestionId) ??
    GRAMMAR_QUESTIONS[0];

  // Trigger audio notification + green/red screen flash on every answer ball event
  useEffect(() => {
    const ball = roomState.lastBallEvent;
    if (!ball || ball.id === lastSoundBallIdRef.current) {
      return;
    }
    lastSoundBallIdRef.current = ball.id;

    if (ball.type === 'kickoff') {
      soundEngine.playWhistle(false);
      return;
    }

    if (flashTimerRef.current) {
      window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = null;
    }

    if (ball.type === 'goal') {
      const teamLabel = ball.team === 'red' ? 'Tim Nexus' : 'Tim Genius';
      setScreenFlash({
        id: ball.id,
        kind: 'correct',
        label: `BENAR! GOL ${teamLabel}!`,
      });
      soundEngine.playCorrectNotification();
      soundEngine.playKick();
      window.setTimeout(() => soundEngine.playGoalCelebration(), 160);
    } else if (ball.type === 'save' || ball.type === 'miss') {
      const teamLabel = ball.team === 'red' ? 'Tim Nexus' : 'Tim Genius';
      setScreenFlash({
        id: ball.id,
        kind: 'wrong',
        label: `SALAH! Tembakan ${teamLabel} Gagal`,
      });
      soundEngine.playWrongNotification();
      soundEngine.playKick();
      window.setTimeout(() => soundEngine.playSaveOrMiss(), 140);
    }

    flashTimerRef.current = window.setTimeout(() => {
      setScreenFlash(null);
    }, 550);
  }, [roomState.lastBallEvent]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (roomState.phase !== lastPhaseRef.current) {
      lastPhaseRef.current = roomState.phase;
      if (roomState.phase === 'match_over') {
        soundEngine.stopHeartbeat();
        soundEngine.stopCheerfulMusic();
        soundEngine.playWhistle(true);
        window.setTimeout(() => soundEngine.playVictoryFanfare(), 350);
      }
    }

    if (roomState.phase === 'question' || roomState.phase === 'resolving') {
      if (!muted && musicOn) {
        soundEngine.startCheerfulMusic(false);
      }
      if (roomState.phase === 'question' && !muted) {
        soundEngine.startHeartbeat(true);
      }
    } else {
      soundEngine.stopHeartbeat();
      if (roomState.phase !== 'match_over') {
        soundEngine.stopCheerfulMusic();
      }
    }
  }, [roomState.phase, roomState.currentQuestionIndex, muted, musicOn]);

  // Boost heartbeat speed when one team already missed
  useEffect(() => {
    if (
      roomState.phase === 'question' &&
      roomState.lockedTeams.length === 1 &&
      !muted
    ) {
      soundEngine.boostHeartbeat();
    }
  }, [roomState.phase, roomState.lockedTeams.length, muted]);

  useEffect(() => {
    return () => {
      soundEngine.stopHeartbeat();
      soundEngine.stopCheerfulMusic();
    };
  }, []);

  const triggerTeamAnswer = (team: TeamId, optionIndex: number) => {
    const now = performance.now();
    if (
      lastTapRef.current &&
      lastTapRef.current.team === team &&
      lastTapRef.current.qId === activeQuestion.id &&
      now - lastTapRef.current.ts < 250
    ) {
      return;
    }
    lastTapRef.current = { team, qId: activeQuestion.id, ts: now };
    soundEngine.unlock();
    onSubmitAnswer(activeQuestion.id, optionIndex, team);
  };

  // Keyboard shortcuts (simultaneous independent keys for Tim Nexus 1-4 & Tim Genius 7-0)
  useEffect(() => {
    if (roomState.phase !== 'question') return;
    const handleKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (!bothOnline) {
        const redKeys: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
        };
        const blueKeys: Record<string, number> = {
          '7': 0,
          '8': 1,
          '9': 2,
          '0': 3,
        };
        if (key in redKeys && !roomState.lockedTeams.includes('red')) {
          soundEngine.unlock();
          onSubmitAnswer(activeQuestion.id, redKeys[key], 'red');
        } else if (key in blueKeys && !roomState.lockedTeams.includes('blue')) {
          soundEngine.unlock();
          onSubmitAnswer(activeQuestion.id, blueKeys[key], 'blue');
        }
        return;
      }

      const map: Record<string, number> = {
        '1': 0,
        '2': 1,
        '3': 2,
        '4': 3,
        a: 0,
        b: 1,
        c: 2,
        d: 3,
      };
      if (
        key in map &&
        currentPlayer &&
        !roomState.lockedTeams.includes(currentPlayer.team)
      ) {
        soundEngine.unlock();
        onSubmitAnswer(activeQuestion.id, map[key], currentPlayer.team);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    roomState.phase,
    roomState.lockedTeams,
    bothOnline,
    activeQuestion.id,
    currentPlayer,
    onSubmitAnswer,
  ]);

  const isResolving = roomState.phase === 'resolving';
  const redAnswered = roomState.lockedTeams.includes('red');
  const blueAnswered = roomState.lockedTeams.includes('blue');
  const redWrongIdx = roomState.wrongOptions?.red?.[0] ?? null;
  const blueWrongIdx = roomState.wrongOptions?.blue?.[0] ?? null;

  const resolvingAttempt =
    isResolving && roomState.lastRoundResult?.questionId === activeQuestion.id
      ? roomState.lastRoundResult.attempts[
          roomState.lastRoundResult.attempts.length - 1
        ]
      : null;

  return (
    <div className="min-h-screen bg-[#1C070F] text-rose-50 flex flex-col relative">
      {/* Screen Flash Notification Overlay (Green for Correct, Red for Wrong) */}
      {screenFlash && (
        <div
          key={screenFlash.id}
          aria-live="polite"
          className={`fixed inset-0 z-50 pointer-events-none flex items-start justify-center pt-16 transition-opacity duration-500 ${
            screenFlash.kind === 'correct'
              ? 'bg-emerald-500/30 ring-8 ring-inset ring-emerald-400/80'
              : 'bg-red-500/35 ring-8 ring-inset ring-red-500/80'
          }`}
        >
          <div
            className={`px-6 py-3 rounded-xl shadow-2xl border text-base sm:text-xl font-display font-extrabold tracking-tight ${
              screenFlash.kind === 'correct'
                ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
                : 'bg-red-950/95 border-red-400 text-red-200'
            }`}
          >
            {screenFlash.label}
          </div>
        </div>
      )}

      {/* Clean Single-Row Game Header */}
      <header className="border-b border-[#7F1D3A]/70 bg-[#2D0A18]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display font-bold text-lg text-white whitespace-nowrap">
              Gem Bola Bahasa
            </span>
            <span className="text-rose-300/60" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-rose-100 whitespace-nowrap">
              <span
                className={`w-2 h-2 rounded-full ${
                  connectionStatus === 'connected'
                    ? 'bg-emerald-400'
                    : 'bg-amber-400'
                }`}
              />
              <span>
                {bothOnline
                  ? '2 Pemain Online'
                  : connectionStatus === 'connected'
                    ? 'Tim Nexus vs Tim Genius'
                    : 'Menyambung...'}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!bothOnline && (
              <div className="hidden sm:flex items-center gap-1 p-1 bg-[#17040C] rounded-lg border border-[#7F1D3A]/70">
                <button
                  type="button"
                  onClick={() => onSwitchTeam('red')}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    currentPlayer?.team === 'red'
                      ? 'bg-red-600 text-white'
                      : 'text-rose-200/70 hover:text-white'
                  }`}
                >
                  Tim Nexus
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchTeam('blue')}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    currentPlayer?.team === 'blue'
                      ? 'bg-blue-600 text-white'
                      : 'text-rose-200/70 hover:text-white'
                  }`}
                >
                  Tim Genius
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const next = !musicOn;
                setMusicOn(next);
                soundEngine.unlock();
                soundEngine.setMusicEnabled(next);
                if (next && !muted) {
                  soundEngine.startCheerfulMusic(false);
                }
              }}
              aria-label={musicOn ? 'Matikan musik ceria' : 'Nyalakan musik ceria'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                musicOn && !muted
                  ? 'bg-[#7A1836] hover:bg-[#8E1D40] border-rose-400/50 text-white'
                  : 'bg-[#5C1229] hover:bg-[#7A1836] border-[#881337]/80 text-rose-200/75'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {musicOn ? 'Musik' : 'Musik Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5C1229] hover:bg-[#7A1836] border border-[#881337]/80 text-xs font-medium text-rose-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-rose-300" />
              ) : (
                <Volume2 className="w-4 h-4 text-rose-200" />
              )}
              <span className="hidden sm:inline">
                {muted ? 'Bisu' : 'Suara'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playTick();
                onRestart();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5C1229] hover:bg-[#7A1836] border border-[#881337]/80 text-xs font-medium text-rose-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Mulai Ulang</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Arena Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4">
        <MatchScoreboardBar
          redScore={roomState.redScore}
          blueScore={roomState.blueScore}
          players={roomState.players}
          currentQuestionIndex={roomState.currentQuestionIndex}
          totalQuestions={roomState.totalQuestions}
          topic={activeQuestion.topic}
          phase={roomState.phase}
          lastRoundResult={roomState.lastRoundResult}
          roundHistory={roomState.roundHistory}
        />

        {/* Animated Burgundy Stadium Pitch (2 Players: Gawang Nexus vs Gawang Genius) */}
        <SoccerPitchCanvas
          phase={roomState.phase}
          lastBallEvent={roomState.lastBallEvent}
          lockedTeams={roomState.lockedTeams}
          redScore={roomState.redScore}
          blueScore={roomState.blueScore}
        />

        {/* Quick Cheers Bar */}
        {roomState.phase !== 'match_over' && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="text-xs text-rose-200/80 mr-1 whitespace-nowrap">
                Sorakan:
              </span>
              {QUICK_CHEERS.map((msg) => (
                <button
                  key={msg}
                  type="button"
                  onClick={() => onSendCheer(msg)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#5C1229] hover:bg-[#7A1836] border border-[#881337]/80 text-xs text-rose-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Send className="w-3 h-3 text-rose-300" />
                  <span>{msg}</span>
                </button>
              ))}
            </div>
            {cheers.length > 0 && (
              <div className="flex items-center gap-2 text-xs text-slate-300 truncate">
                {cheers.slice(-2).map((c) => (
                  <span key={c.id} className="truncate">
                    <strong
                      className={
                        c.team === 'red' ? 'text-red-400' : 'text-blue-400'
                      }
                    >
                      {c.playerName}:
                    </strong>{' '}
                    {c.message}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Side-by-side Simultaneous Question Cards */}
        {(roomState.phase === 'question' || roomState.phase === 'resolving') && (
          <section
            aria-label="Soal Berdampingan Tim Nexus dan Tim Genius"
            className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 items-stretch"
          >
            {/* SISI KIRI: TIM NEXUS */}
            <div
              className={`bg-[#FFF9FA] text-slate-900 rounded-xl border-2 p-5 flex flex-col justify-between gap-4 ${
                canControlRed && !redAnswered
                  ? 'border-red-500 shadow-lg shadow-black/30'
                  : 'border-rose-200 opacity-75'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-red-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-red-500 shrink-0" />
                    <span className="font-display font-bold text-base text-red-700">
                      Tim Nexus
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">
                      {!canControlRed
                        ? 'Online'
                        : redAnswered
                          ? 'Salah (Menunggu Genius)'
                          : ''}
                    </span>
                    <span className="font-mono tabular-nums text-xs font-bold px-2.5 py-1 rounded bg-red-600 text-white">
                      Skor: {roomState.redScore}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    Soal {roomState.currentQuestionIndex + 1}/
                    {roomState.totalQuestions}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeQuestion.topic}</span>
                </div>

                <h2 className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
                  {activeQuestion.question}
                </h2>
              </div>

              <div className="space-y-2.5">
                {activeQuestion.options.map((opt, idx) => {
                  const wasWrongInRound = redWrongIdx === idx;
                  const wasPickedWinner =
                    resolvingAttempt?.team === 'red' &&
                    resolvingAttempt.optionIndex === idx &&
                    resolvingAttempt.correct;

                  const stateClasses = wasPickedWinner
                    ? 'border-emerald-600 bg-emerald-100 text-emerald-950'
                    : wasWrongInRound
                      ? 'border-red-600 bg-red-100 text-red-950'
                      : 'border-red-200 bg-red-50/30 hover:border-red-500 hover:bg-red-50';

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!canControlRed || isResolving || redAnswered}
                      onPointerDown={() => {
                        if (!canControlRed || isResolving || redAnswered) return;
                        triggerTeamAnswer('red', idx);
                      }}
                      onClick={() => {
                        if (!canControlRed || isResolving || redAnswered) return;
                        triggerTeamAnswer('red', idx);
                      }}
                      className={`w-full text-left px-3.5 py-3 rounded-lg border transition-colors flex items-start gap-3 cursor-pointer min-h-[48px] disabled:cursor-default ${stateClasses}`}
                    >
                      <span className="font-mono font-bold text-xs px-2.5 py-1 rounded bg-red-100 text-red-700 shrink-0">
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="text-sm text-slate-800 leading-snug">
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SISI KANAN: TIM GENIUS */}
            <div
              className={`bg-[#FFF9FA] text-slate-900 rounded-xl border-2 p-5 flex flex-col justify-between gap-4 ${
                canControlBlue && !blueAnswered
                  ? 'border-blue-500 shadow-lg shadow-black/30'
                  : 'border-rose-200 opacity-75'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-blue-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-blue-500 shrink-0" />
                    <span className="font-display font-bold text-base text-blue-700">
                      Tim Genius
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">
                      {!canControlBlue
                        ? 'Online'
                        : blueAnswered
                          ? 'Salah (Menunggu Nexus)'
                          : ''}
                    </span>
                    <span className="font-mono tabular-nums text-xs font-bold px-2.5 py-1 rounded bg-blue-600 text-white">
                      Skor: {roomState.blueScore}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    Soal {roomState.currentQuestionIndex + 1}/
                    {roomState.totalQuestions}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeQuestion.topic}</span>
                </div>

                <h2 className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
                  {activeQuestion.question}
                </h2>
              </div>

              <div className="space-y-2.5">
                {activeQuestion.options.map((opt, idx) => {
                  const wasWrongInRound = blueWrongIdx === idx;
                  const wasPickedWinner =
                    resolvingAttempt?.team === 'blue' &&
                    resolvingAttempt.optionIndex === idx &&
                    resolvingAttempt.correct;

                  const stateClasses = wasPickedWinner
                    ? 'border-emerald-600 bg-emerald-100 text-emerald-950'
                    : wasWrongInRound
                      ? 'border-red-600 bg-red-100 text-red-950'
                      : 'border-blue-200 bg-blue-50/30 hover:border-blue-500 hover:bg-blue-50';

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!canControlBlue || isResolving || blueAnswered}
                      onPointerDown={() => {
                        if (!canControlBlue || isResolving || blueAnswered) return;
                        triggerTeamAnswer('blue', idx);
                      }}
                      onClick={() => {
                        if (!canControlBlue || isResolving || blueAnswered) return;
                        triggerTeamAnswer('blue', idx);
                      }}
                      className={`w-full text-left px-3.5 py-3 rounded-lg border transition-colors flex items-start gap-3 cursor-pointer min-h-[48px] disabled:cursor-default ${stateClasses}`}
                    >
                      <span className="font-mono font-bold text-xs px-2.5 py-1 rounded bg-blue-100 text-blue-700 shrink-0">
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="text-sm text-slate-800 leading-snug">
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* WINNER SCREEN IMMEDIATELY WHEN ALL QUESTIONS ARE FINISHED */}
        {roomState.phase === 'match_over' && (
          <section
            aria-label="Pemenang Pertandingan"
            className="bg-[#FFF9FA] text-slate-900 rounded-xl border-2 border-[#9F2449]/75 shadow-xl overflow-hidden"
          >
            <div className="bg-[#2D0A18] text-white px-6 py-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 border-b border-[#7F1D3A]/70">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-[#881337]/40 border border-rose-400/50 flex items-center justify-center text-rose-200 shrink-0">
                  {roomState.redScore === roomState.blueScore ? (
                    <Award className="w-7 h-7" />
                  ) : (
                    <Trophy className="w-7 h-7" />
                  )}
                </div>
                <div>
                  <p className="text-xs text-rose-200 font-semibold">
                    Semua {roomState.totalQuestions} Soal Selesai · Hasil Akhir
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white mt-0.5">
                    {roomState.redScore > roomState.blueScore
                      ? 'Tim Nexus Amazing and The Winner!'
                      : roomState.blueScore > roomState.redScore
                        ? 'Tim Genius Amazing and The Winner!'
                        : 'Tim Nexus & Tim Genius Amazing — Seri!'}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-4 bg-[#17040C] border border-[#881337]/80 rounded-xl px-5 py-3.5 self-start sm:self-auto">
                <div className="text-center">
                  <div className="text-xs text-red-400 font-semibold">
                    Tim Nexus
                  </div>
                  <div className="font-mono tabular-nums text-4xl font-extrabold text-white">
                    {roomState.redScore}
                  </div>
                </div>
                <span className="text-rose-300/60 font-mono text-2xl">:</span>
                <div className="text-center">
                  <div className="text-xs text-blue-400 font-semibold">
                    Tim Genius
                  </div>
                  <div className="font-mono tabular-nums text-4xl font-extrabold text-white">
                    {roomState.blueScore}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900 mb-3">
                  Ringkasan Jawaban & Pembahasan ({roomState.roundHistory.length}{' '}
                  Soal)
                </h3>
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {roomState.roundHistory.map((r, idx) => {
                    const q = GRAMMAR_QUESTIONS.find(
                      (item) => item.id === r.questionId,
                    );
                    if (!q) return null;
                    return (
                      <div
                        key={`${r.questionId}-${idx}`}
                        className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 text-sm space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {idx + 1}. {q.topic}
                          </span>
                          <span
                            className={`text-xs font-mono tabular-nums font-semibold ${
                              r.winnerTeam === 'red'
                                ? 'text-red-600'
                                : r.winnerTeam === 'blue'
                                  ? 'text-blue-600'
                                  : 'text-slate-500'
                            }`}
                          >
                            {r.winnerTeam === 'red'
                              ? 'GOL Tim Nexus (+1)'
                              : r.winnerTeam === 'blue'
                                ? 'GOL Tim Genius (+1)'
                                : 'Salah (0 Gol)'}
                          </span>
                        </div>
                        <p className="text-slate-700 text-xs sm:text-sm">
                          <strong>
                            Jawaban {OPTION_LETTERS[q.correctIndex]}:
                          </strong>{' '}
                          {q.options[q.correctIndex]}
                        </p>
                        <p className="text-slate-600 text-xs leading-relaxed">
                          {q.explanation}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end pt-2 border-t border-rose-200">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playTick();
                    onRestart();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#881337] hover:bg-[#9F1239] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Main Lagi</span>
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
