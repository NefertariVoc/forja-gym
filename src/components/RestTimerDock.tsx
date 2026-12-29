import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  SkipForward,
  Timer,
} from 'lucide-react';
import type { RestTimerState } from '../types/workout';
import { formatDuration, getRestRemainingSeconds } from '../utils/metrics';
import { REST_PRESETS } from '../utils/constants';

interface RestTimerDockProps {
  timer: RestTimerState;
  justFinished: boolean;
  onAdjust: (deltaSeconds: number) => void;
  onSetDuration: (seconds: number) => void;
  onSkip: () => void;
  onDismissFinished: () => void;
}

export const RestTimerDock: React.FC<RestTimerDockProps> = ({
  timer,
  justFinished,
  onAdjust,
  onSetDuration,
  onSkip,
  onDismissFinished,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!timer.running) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [timer.running, timer.endsAt]);

  if (!timer.running && !justFinished) return null;

  const remaining = timer.running ? getRestRemainingSeconds(timer, now) : 0;
  const total = Math.max(1, timer.durationSeconds);
  const progress = timer.running ? Math.max(0, Math.min(1, remaining / total)) : 0;

  return (
    <div
      className={`fixed left-3 right-3 z-40 mx-auto max-w-lg rounded-2xl border bg-[#13151A]/95 backdrop-blur-xl shadow-2xl transition-all ${
        justFinished
          ? 'border-[#F5A623] rest-done-pulse'
          : 'border-[#272B36]'
      }`}
      style={{ bottom: 'calc(68px + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Top progress bar */}
      <div className="h-1 w-full overflow-hidden rounded-t-2xl bg-[#1B1E26]">
        <div
          className={`h-full transition-all duration-200 ${
            justFinished ? 'bg-[#22C55E] w-full' : 'bg-[#F5A623]'
          }`}
          style={{ width: justFinished ? '100%' : `${progress * 100}%` }}
        />
      </div>

      {justFinished ? (
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22C55E]/20 text-[#22C55E]">
              <Check className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#F3F4F6]">¡Descanso listo!</p>
              <p className="truncate text-xs text-[#9CA3AF]">
                {timer.exerciseName || 'Siguiente serie'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissFinished}
            className="min-h-[40px] rounded-xl bg-[#F5A623] px-4 text-sm font-bold text-[#0B0C0F] active:scale-95"
          >
            OK
          </button>
        </div>
      ) : (
        <div className="px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            {/* Timer tap to expand presets */}
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-left active:bg-[#1B1E26]"
            >
              <Timer className="h-4 w-4 shrink-0 text-[#F5A623]" />
              <div>
                <div className="flex items-center gap-1">
                  <span className="font-mono text-2xl font-bold leading-none tabular-nums text-[#F3F4F6]">
                    {formatDuration(remaining)}
                  </span>
                  {expanded ? (
                    <ChevronDown className="h-4 w-4 text-[#9CA3AF]" />
                  ) : (
                    <ChevronUp className="h-4 w-4 text-[#9CA3AF]" />
                  )}
                </div>
                <p className="mt-0.5 max-w-[110px] truncate text-[11px] text-[#9CA3AF]">
                  {timer.exerciseName || 'Descanso'}
                </p>
              </div>
            </button>

            {/* Quick adjust buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAdjust(-15)}
                className="flex min-h-[42px] min-w-[44px] items-center justify-center rounded-xl border border-[#272B36] bg-[#1B1E26] px-2 font-mono text-xs font-semibold text-[#E5E7EB] active:scale-95"
              >
                <Minus className="h-3 w-3 mr-0.5" />
                15
              </button>
              <button
                type="button"
                onClick={() => onAdjust(15)}
                className="flex min-h-[42px] min-w-[44px] items-center justify-center rounded-xl border border-[#272B36] bg-[#1B1E26] px-2 font-mono text-xs font-semibold text-[#E5E7EB] active:scale-95"
              >
                <Plus className="h-3 w-3 mr-0.5" />
                15
              </button>
              <button
                type="button"
                onClick={() => onAdjust(30)}
                className="hidden sm:flex min-h-[42px] min-w-[44px] items-center justify-center rounded-xl border border-[#272B36] bg-[#1B1E26] px-2 font-mono text-xs font-semibold text-[#E5E7EB] active:scale-95"
              >
                +30
              </button>
              <button
                type="button"
                onClick={onSkip}
                aria-label="Saltar descanso"
                className="flex min-h-[42px] items-center gap-1 rounded-xl bg-[#F5A623] px-3 text-xs font-bold text-[#0B0C0F] active:scale-95"
              >
                <SkipForward className="h-4 w-4" />
                <span className="hidden xs:inline">Saltar</span>
              </button>
            </div>
          </div>

          {expanded && (
            <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#272B36] pt-2.5">
              {REST_PRESETS.map((secs) => (
                <button
                  key={secs}
                  type="button"
                  onClick={() => {
                    onSetDuration(secs);
                    setExpanded(false);
                  }}
                  className={`min-h-[36px] flex-1 min-w-[54px] rounded-lg border font-mono text-xs font-semibold transition-colors ${
                    timer.durationSeconds === secs
                      ? 'border-[#F5A623] bg-[#F5A623]/20 text-[#F5A623]'
                      : 'border-[#272B36] bg-[#1B1E26] text-[#D1D5DB]'
                  }`}
                >
                  {formatDuration(secs)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
