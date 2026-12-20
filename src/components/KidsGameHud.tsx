import { useState } from 'react';
import { Flame, Pause, Play, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type { AimZone, DifficultyMode, KidGameState, PlayableGameMode } from '../types/stadium';

interface KidsGameHudProps {
  state: KidGameState;
  onPitch: () => void;
  onSwing: () => void;
  onRestart: () => void;
  onTogglePause: () => void;
  onReplay: () => void;
  onChangeDifficulty: (d: DifficultyMode) => void;
  onChangeMode: (m: PlayableGameMode) => void;
  onChangeAim: (a: AimZone) => void;
  onExit: () => void;
}

export function KidsGameHud({
  state,
  onPitch,
  onSwing,
  onRestart,
  onTogglePause,
  onReplay,
  onChangeDifficulty,
  onChangeMode,
  onChangeAim,
  onExit,
}: KidsGameHudProps) {
  const [showOptions, setShowOptions] = useState(false);

  if (!state.active) return null;

  const progressPct = Math.min(100, Math.max(0, (state.timingProgress / 1.15) * 100));
  const sweetLeftPct = (state.sweetStart / 1.15) * 100;
  const sweetWidthPct = ((state.sweetEnd - state.sweetStart) / 1.15) * 100;
  const isDerby = state.mode === 'derby';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.625rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-center gap-1.5 px-2.5 sm:px-4">
      {/* Optional Compact Settings Popover (keeps main batting view completely clear) */}
      {showOptions && (
        <div
          className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-lg border border-white/14 px-2.5 py-2 shadow-xl"
          style={{ backgroundColor: 'rgba(11, 17, 26, 0.94)' }}
        >
          <div className="flex items-center gap-0.5 rounded-md bg-white/8 p-0.5">
            <button
              onClick={() => {
                onChangeMode('practice');
                setShowOptions(false);
              }}
              className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                state.mode === 'practice' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              Practice
            </button>
            <button
              onClick={() => {
                onChangeMode('derby');
                setShowOptions(false);
              }}
              className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                isDerby ? 'bg-[#b51e2e] text-white' : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              HR Derby
            </button>
            <button
              onClick={() => {
                onChangeMode('match');
                setShowOptions(false);
              }}
              className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                state.mode === 'match' ? 'bg-[#b51e2e] text-white' : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              3-Inning Game
            </button>
          </div>
          <div className="flex items-center gap-0.5 rounded-md bg-white/8 p-0.5">
            {(['easy', 'allstar', 'pro'] as DifficultyMode[]).map((d) => (
              <button
                key={d}
                onClick={() => {
                  onChangeDifficulty(d);
                  setShowOptions(false);
                }}
                className={`rounded px-2 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  state.difficulty === d ? 'bg-[#164030] text-white' : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                {d === 'easy' ? 'Easy' : d === 'allstar' ? 'All-Star' : 'Pro'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sleek Single-Band Batting Dock tucked cleanly at the bottom edge */}
      <div
        className="pointer-events-auto w-full max-w-[500px] rounded-xl border border-white/14 px-3 py-2 shadow-2xl"
        style={{ backgroundColor: 'rgba(11, 17, 26, 0.88)' }}
      >
        {/* Top Micro Row: Score + Aim + Options + Exit */}
        <div className="flex items-center justify-between gap-2 tabular-nums">
          <div className="flex items-center gap-2 text-xs text-slate-200 min-w-0 truncate">
            {state.mode === 'practice' ? (
              <>
                <span className="font-mono font-bold text-sky-300">PRACTICE</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono text-[#fbbf24]">{state.homeRuns} HR</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono text-slate-300">Unscored</span>
              </>
            ) : isDerby ? (
              <>
                <span className="font-mono font-bold text-white">{state.score}</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono text-[#fbbf24]">{state.homeRuns} HR</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono text-sky-300">{state.pitchesLeft} left</span>
                {state.bestScore > 0 && (
                  <span className="hidden sm:inline font-mono text-[10px] text-slate-400">
                    Best {state.bestScore}
                  </span>
                )}
                {state.streak >= 2 && (
                  <span className="inline-flex items-center gap-0.5 font-mono text-[#fbbf24]">
                    <Flame className="h-3 w-3" />
                    {state.streak}
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="font-mono font-bold text-white">
                  {state.homeScore}–{state.awayScore}
                </span>
                <span className="text-slate-500">·</span>
                <span className="font-mono text-[#fbbf24]">Inn {state.inning}</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono text-sky-300">
                  {state.balls}-{state.strikes} ({state.outs}O)
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <div className="flex items-center gap-0.5 rounded bg-white/8 p-0.5">
              {([
                ['lf', 'LF'],
                ['cf', 'CF'],
                ['rf', 'RF'],
              ] as [AimZone, string][]).map(([zone, label]) => (
                <button
                  key={zone}
                  onClick={() => onChangeAim(zone)}
                  title={`Aim ${label}`}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-mono font-semibold cursor-pointer transition-colors ${
                    state.aim === zone ? 'bg-[#d4a34b] text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              onClick={onReplay}
              aria-label="Instant replay"
              title="Instant Replay (R)"
              className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-[#fbbf24] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onTogglePause}
              aria-label={state.paused ? 'Resume' : 'Pause'}
              title="Pause / Resume (P)"
              className={`rounded p-1 transition-colors cursor-pointer ${
                state.paused ? 'bg-[#d4a34b] text-slate-950' : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {state.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={() => setShowOptions((v) => !v)}
              aria-label="Batting options"
              title="Mode & difficulty"
              className={`rounded p-1 transition-colors cursor-pointer ${
                showOptions ? 'bg-white/20 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onExit}
              aria-label="Exit batting"
              title="Exit batting"
              className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Thin Timing Meter + Primary Action Side by Side */}
        <div className="mt-2 flex items-center gap-2.5">
          <div className="flex-1 min-w-0">
            <div className="relative h-4 w-full overflow-hidden rounded-full border border-white/15 bg-slate-900">
              <div
                className="absolute top-0 bottom-0 bg-emerald-600/75"
                style={{ left: `${sweetLeftPct}%`, width: `${sweetWidthPct}%` }}
              />
              <div
                className="absolute top-0 bottom-0 bg-amber-400/85"
                style={{
                  left: `${sweetLeftPct + sweetWidthPct * 0.28}%`,
                  width: `${sweetWidthPct * 0.44}%`,
                }}
              />
              {state.phase === 'pitching' && (
                <div
                  className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#b51e2e] bg-white shadow"
                  style={{ left: `${progressPct}%` }}
                />
              )}
            </div>
            <div className="mt-1 flex items-center justify-between gap-2 text-[11px] leading-none">
              <span className="text-slate-200 truncate">{state.lastBanner}</span>
              {state.phase === 'pitching' && (
                <span className="font-mono text-sky-300 shrink-0">{state.pitchKind}</span>
              )}
              {state.phase === 'result' && state.lastDistanceFt > 0 && (
                <span className="font-mono text-[#fbbf24] shrink-0">{state.lastDistanceFt} ft</span>
              )}
            </div>
            {state.hintText && (
              <div className="mt-1 truncate text-[10px] text-slate-400">
                {state.paused ? 'PAUSED — tap Play or press P to resume.' : state.hintText}
              </div>
            )}
          </div>

          <div className="shrink-0">
            {state.phase === 'ready' && (
              <button
                onClick={onPitch}
                className="rounded-lg bg-[#164030] px-4 py-2 text-sm font-bold tracking-wide text-white hover:bg-[#1e5440] active:bg-[#1e5440] transition-colors whitespace-nowrap cursor-pointer"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                PITCH
              </button>
            )}
            {state.phase === 'pitching' && (
              <button
                onClick={onSwing}
                className="rounded-lg bg-[#b51e2e] px-4 py-2 text-sm font-bold tracking-wide text-white hover:bg-[#cf2538] active:bg-[#cf2538] transition-colors whitespace-nowrap cursor-pointer"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                SWING
              </button>
            )}
            {state.phase === 'result' && (
              <div className="px-2 py-1.5 text-xs font-mono font-semibold text-[#fbbf24] tabular-nums whitespace-nowrap">
                {state.lastPoints > 0 ? `+${state.lastPoints}` : 'Next...'}
              </div>
            )}
            {state.phase === 'finished' && (
              <button
                onClick={onRestart}
                className="flex items-center gap-1 rounded-lg bg-[#d4a34b] px-3 py-2 text-xs font-bold text-slate-950 hover:bg-[#e3b55f] transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Again</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
