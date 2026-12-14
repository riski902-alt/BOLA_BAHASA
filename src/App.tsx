import { useState } from 'react';
import { MatchArena } from './components/MatchArena';
import { useMultiplayerRoom } from './hooks/useMultiplayerRoom';
import { soundEngine } from './utils/soundEngine';

export default function App() {
  const [muted, setMuted] = useState(false);
  const mp = useMultiplayerRoom();

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next) {
      soundEngine.unlock();
      soundEngine.playTick();
    }
  };

  if (mp.errorMessage && !mp.roomState) {
    return (
      <div className="min-h-screen bg-[#1C070F] text-rose-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFF9FA] text-slate-900 rounded-xl border border-rose-200 p-6 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-slate-900">
            Pertandingan Sedang Penuh
          </h1>
          <p className="text-sm text-slate-600">{mp.errorMessage}</p>
          <button
            type="button"
            onClick={mp.retryEnter}
            className="px-5 py-2.5 rounded-lg bg-[#881337] hover:bg-[#9F1239] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Coba Masuk Lagi
          </button>
        </div>
      </div>
    );
  }

  if (!mp.roomState || !mp.playerId) {
    return (
      <div className="min-h-screen bg-[#1C070F] text-rose-50 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <h1 className="font-display text-2xl font-bold text-white">
            Gem Bola Bahasa
          </h1>
          <p className="text-sm text-rose-200/80">
            Menyiapkan lapangan pertandingan Tim Nexus vs Tim Genius...
          </p>
        </div>
      </div>
    );
  }

  return (
    <MatchArena
      roomState={mp.roomState}
      playerId={mp.playerId}
      connectionStatus={mp.connectionStatus}
      serverOffsetMs={mp.serverOffsetMs}
      cheers={mp.cheers}
      muted={muted}
      onToggleMute={handleToggleMute}
      onSwitchTeam={mp.switchTeam}
      onSubmitAnswer={mp.submitAnswer}
      onNextQuestion={mp.nextQuestion}
      onRestart={mp.restartMatch}
      onSendCheer={mp.sendCheer}
    />
  );
}
