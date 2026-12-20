import { Radio, RotateCcw, Sparkles } from 'lucide-react';
import type { CommentaryLine } from '../engine/commentator';

interface BroadcastTickerProps {
  caption: CommentaryLine | null;
  replayActive: boolean;
  replayLabel?: string;
  reducedMotion: boolean;
  onStopReplay: () => void;
  onReplayLast: () => void;
}

export function BroadcastTicker({
  caption,
  replayActive,
  replayLabel,
  reducedMotion,
  onStopReplay,
  onReplayLast,
}: BroadcastTickerProps) {
  return (
    <>
      {/* Subtle scene-change replay wipe overlay (disabled in reduced motion) */}
      {replayActive && (
        <div className="pointer-events-none fixed inset-0 z-25 flex flex-col justify-between border-4 border-[#d4a34b]/60">
          <div
            className="flex items-center justify-between px-4 py-2 text-xs font-bold tracking-wider uppercase text-slate-950"
            style={{ backgroundColor: 'rgba(212, 163, 75, 0.94)' }}
          >
            <div className="flex items-center gap-2">
              <span className={reducedMotion ? '' : 'animate-pulse'}>●</span>
              <span>Instant Replay · {replayLabel || 'Slow Motion'}</span>
            </div>
            <button
              onClick={onStopReplay}
              className="pointer-events-auto rounded bg-slate-950 px-2.5 py-0.5 text-[11px] font-semibold text-[#fef3c7] hover:bg-slate-800 cursor-pointer"
            >
              Exit Replay
            </button>
          </div>
          <div
            className="h-1 w-full"
            style={{ backgroundColor: 'rgba(181, 30, 46, 0.85)' }}
          />
        </div>
      )}

      {/* Compact Broadcast Caption Strip above bottom controls */}
      {caption && !replayActive && (
        <div className="pointer-events-none fixed bottom-[max(4.1rem,calc(env(safe-area-inset-bottom)+3.7rem))] left-1/2 z-15 flex w-[calc(100vw-1.5rem)] max-w-[660px] -translate-x-1/2 items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-1.5 shadow-lg"
          style={{ backgroundColor: 'rgba(11, 17, 26, 0.78)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {caption.persona === 'hint' ? (
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
            ) : (
              <Radio className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            )}
            <span className="hidden sm:inline shrink-0 text-[10px] font-bold uppercase tracking-wider text-[#d4a34b]">
              {caption.speaker}
            </span>
            <p className="truncate text-[11px] text-slate-100">{caption.text}</p>
          </div>
          <button
            onClick={onReplayLast}
            title="Replay last big hit (R)"
            className="pointer-events-auto flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#fef3c7] hover:bg-white/20 transition-colors shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            <span>Replay</span>
          </button>
        </div>
      )}
    </>
  );
}
