import { CheckCircle2, Trophy, XCircle } from 'lucide-react';
import { GRAMMAR_QUESTIONS } from '../shared/questions';
import type { GamePhase, PlayerInfo, RoundResult } from '../shared/types';

interface MatchScoreboardBarProps {
  redScore: number;
  blueScore: number;
  players: PlayerInfo[];
  currentQuestionIndex: number;
  totalQuestions: number;
  topic: string;
  phase: GamePhase;
  lastRoundResult: RoundResult | null;
  roundHistory: RoundResult[];
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function MatchScoreboardBar({
  redScore,
  blueScore,
  players,
  currentQuestionIndex,
  totalQuestions,
  topic,
  phase,
  lastRoundResult,
  roundHistory,
}: MatchScoreboardBarProps) {
  const redPlayers = players.filter((p) => p.team === 'red' && p.connected);
  const bluePlayers = players.filter((p) => p.team === 'blue' && p.connected);

  const redWrongCount = roundHistory.reduce(
    (sum, r) =>
      sum + r.attempts.filter((a) => a.team === 'red' && !a.correct).length,
    0,
  );
  const blueWrongCount = roundHistory.reduce(
    (sum, r) =>
      sum + r.attempts.filter((a) => a.team === 'blue' && !a.correct).length,
    0,
  );

  const prevQuestion = lastRoundResult
    ? GRAMMAR_QUESTIONS.find((q) => q.id === lastRoundResult.questionId)
    : null;

  return (
    <section
      aria-label="Papan Skor Tim Nexus vs Tim Genius"
      className="bg-[#2D0A18] border-2 border-[#881337]/80 rounded-xl overflow-hidden shadow-xl shadow-black/40"
    >
      {/* Authentic Scoreboard Title Strip */}
      <div className="bg-[#17040C] border-b border-[#7F1D3A]/60 px-4 py-2 sm:px-6 flex items-center justify-between text-xs">
        <span className="font-display font-bold tracking-wider uppercase text-rose-200">
          Papan Skor Pertandingan
        </span>
        <span className="font-mono tabular-nums text-rose-100 font-semibold">
          Soal {Math.min(currentQuestionIndex + 1, totalQuestions)} dari{' '}
          {totalQuestions}
        </span>
      </div>

      {/* Main Stadium Digital Scoreboard */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-stretch">
        {/* TIM NEXUS */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-gradient-to-r from-red-950/60 to-transparent border-b md:border-b-0 border-[#7F1D3A]/50">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="inline-block w-3.5 h-3.5 rounded-sm bg-red-500 shrink-0" />
              <span className="font-display font-extrabold text-xl sm:text-2xl text-white tracking-tight truncate">
                Tim Nexus
              </span>
            </div>
            <p className="text-xs text-rose-100/80 truncate">
              {redPlayers.length > 0
                ? redPlayers.map((p) => p.name).join(', ')
                : 'Pemain 1 · Gawang Kiri'}
            </p>
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-rose-200/80">
              <span className="text-emerald-300">Gol: {redScore}</span>
              <span aria-hidden="true">·</span>
              <span className="text-red-300">Salah: {redWrongCount}</span>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center bg-[#13030A] border-2 border-red-500/80 rounded-xl px-5 py-2 min-w-[5rem] shadow-inner">
            <span className="text-[10px] font-bold tracking-widest uppercase text-red-400">
              Skor
            </span>
            <span
              className="font-mono tabular-nums text-4xl sm:text-5xl font-extrabold text-white leading-tight"
              aria-label={`Skor Tim Nexus ${redScore}`}
            >
              {redScore}
            </span>
          </div>
        </div>

        {/* Center VS & Topic Divider */}
        <div className="flex flex-col items-center justify-center text-center px-6 py-3 bg-[#17040C]/85 border-b md:border-b-0 md:border-x border-[#7F1D3A]/60">
          <span className="font-display font-extrabold text-xl text-rose-200/80 tracking-widest">
            VS
          </span>
          <span className="text-xs text-rose-200 font-medium mt-1 truncate max-w-[200px]">
            {phase === 'match_over' ? 'Hasil Akhir' : topic}
          </span>
        </div>

        {/* TIM GENIUS */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-gradient-to-l from-blue-950/60 to-transparent">
          <div className="flex flex-col items-center justify-center bg-[#13030A] border-2 border-blue-500/80 rounded-xl px-5 py-2 min-w-[5rem] shadow-inner order-2 md:order-1">
            <span className="text-[10px] font-bold tracking-widest uppercase text-blue-400">
              Skor
            </span>
            <span
              className="font-mono tabular-nums text-4xl sm:text-5xl font-extrabold text-white leading-tight"
              aria-label={`Skor Tim Genius ${blueScore}`}
            >
              {blueScore}
            </span>
          </div>

          <div className="min-w-0 md:text-right space-y-1 order-1 md:order-2">
            <div className="flex items-center md:justify-end gap-2.5">
              <span className="font-display font-extrabold text-xl sm:text-2xl text-white tracking-tight truncate">
                Tim Genius
              </span>
              <span className="inline-block w-3.5 h-3.5 rounded-sm bg-blue-500 shrink-0" />
            </div>
            <p className="text-xs text-rose-100/80 truncate">
              {bluePlayers.length > 0
                ? bluePlayers.map((p) => p.name).join(', ')
                : 'Pemain 2 · Gawang Kanan'}
            </p>
            <div className="flex items-center md:justify-end gap-3 text-xs font-mono tabular-nums text-rose-200/80">
              <span className="text-emerald-300">Gol: {blueScore}</span>
              <span aria-hidden="true">·</span>
              <span className="text-red-300">Salah: {blueWrongCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Post-Answer Scoreboard Strip */}
      {lastRoundResult && prevQuestion && (
        <div className="bg-[#17040C]/95 border-t border-[#7F1D3A]/60 px-4 py-2.5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 min-w-0">
            {lastRoundResult.outcome === 'goal' ? (
              <>
                <Trophy
                  className={`w-4 h-4 shrink-0 ${
                    lastRoundResult.winnerTeam === 'red'
                      ? 'text-red-400'
                      : 'text-blue-400'
                  }`}
                />
                <span className="font-semibold text-white truncate">
                  {lastRoundResult.winnerTeam === 'red'
                    ? 'GOL Tim Nexus (+1 Skor)!'
                    : 'GOL Tim Genius (+1 Skor)!'}
                </span>
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-semibold text-amber-300 truncate">
                  Jawaban Salah — 0 Skor
                </span>
              </>
            )}
            <span className="text-slate-500 hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-300 truncate hidden sm:inline font-mono tabular-nums">
              Nexus {lastRoundResult.redScoreAfter} -{' '}
              {lastRoundResult.blueScoreAfter} Genius
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-emerald-300 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span className="truncate">
              Kunci Soal {prevQuestion.id}:{' '}
              <strong>{OPTION_LETTERS[prevQuestion.correctIndex]}</strong> (
              {prevQuestion.options[prevQuestion.correctIndex]})
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
