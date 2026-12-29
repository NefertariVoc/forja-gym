import React, { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { calculatePlatesPerSide, formatNumber } from '../utils/metrics';

interface PlateCalculatorModalProps {
  initialWeight: number;
  barWeight: number;
  availablePlates: number[];
  unit: 'kg' | 'lb';
  onClose: () => void;
  onApplyWeight?: (weight: number) => void;
}

const PLATE_COLORS: Record<number, { bg: string; height: string; text: string }> = {
  25: { bg: 'bg-[#EF4444]', height: 'h-24', text: 'text-white' },
  20: { bg: 'bg-[#3B82F6]', height: 'h-22', text: 'text-white' },
  15: { bg: 'bg-[#F5A623]', height: 'h-20', text: 'text-[#0B0C0F]' },
  10: { bg: 'bg-[#22C55E]', height: 'h-16', text: 'text-[#0B0C0F]' },
  5: { bg: 'bg-[#F3F4F6]', height: 'h-13', text: 'text-[#0B0C0F]' },
  2.5: { bg: 'bg-[#A78BFA]', height: 'h-11', text: 'text-[#0B0C0F]' },
  1.25: { bg: 'bg-[#6B7280]', height: 'h-9', text: 'text-white' },
};

function getPlateStyle(weight: number) {
  return PLATE_COLORS[weight] ?? { bg: 'bg-[#64748B]', height: 'h-12', text: 'text-white' };
}

export const PlateCalculatorModal: React.FC<PlateCalculatorModalProps> = ({
  initialWeight,
  barWeight: defaultBarWeight,
  availablePlates,
  unit,
  onClose,
  onApplyWeight,
}) => {
  const [target, setTarget] = useState(initialWeight > 0 ? initialWeight : 60);
  const [bar, setBar] = useState(defaultBarWeight);

  const result = calculatePlatesPerSide(target, bar, availablePlates);
  const barOptions = unit === 'kg' ? [20, 15, 10, 7] : [45, 35, 25, 15];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-[#272B36] bg-[#13151A] p-5 space-y-5 safe-bottom sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#F3F4F6]">Calculadora de Discos</h2>
            <p className="text-xs text-[#9CA3AF]">Carga exacta por lado de la barra</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#272B36] bg-[#1B1E26] text-[#D1D5DB]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Target weight adjuster */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#272B36] bg-[#0B0C0F] p-3">
          <button
            type="button"
            onClick={() => setTarget((w) => Math.max(bar, Number((w - 2.5).toFixed(2))))}
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1B1E26] text-[#F3F4F6] active:scale-95"
          >
            <Minus className="h-5 w-5" />
          </button>
          <div className="text-center">
            <input
              type="number"
              inputMode="decimal"
              value={target}
              onChange={(e) => setTarget(Number(e.target.value) || 0)}
              className="w-28 bg-transparent text-center font-mono text-3xl font-bold tabular-nums text-[#F5A623] focus:outline-none"
            />
            <p className="text-xs text-[#9CA3AF]">Peso total ({unit})</p>
          </div>
          <button
            type="button"
            onClick={() => setTarget((w) => Number((w + 2.5).toFixed(2)))}
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1B1E26] text-[#F3F4F6] active:scale-95"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        {/* Bar selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#9CA3AF] shrink-0">Barra:</span>
          {barOptions.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBar(b)}
              className={`min-h-[36px] flex-1 rounded-xl border font-mono text-xs font-semibold ${
                bar === b
                  ? 'border-[#F5A623] bg-[#F5A623]/20 text-[#F5A623]'
                  : 'border-[#272B36] bg-[#1B1E26] text-[#D1D5DB]'
              }`}
            >
              {b} {unit}
            </button>
          ))}
        </div>

        {/* Visual barbell sleeve */}
        <div className="rounded-2xl border border-[#272B36] bg-[#0B0C0F] px-4 py-6">
          <div className="flex items-center justify-center min-h-[104px]">
            {/* Left shaft end */}
            <div className="h-3 w-8 rounded-l bg-[#6B7280]" />
            {/* Collar */}
            <div className="h-10 w-2.5 rounded-sm bg-[#9CA3AF]" />
            {/* Plates */}
            <div className="flex items-center gap-1 px-1">
              {result.perSide.length === 0 ? (
                <span className="px-3 text-xs text-[#6B7280]">Solo barra</span>
              ) : (
                result.perSide.map((p, i) => {
                  const style = getPlateStyle(p);
                  return (
                    <div
                      key={`${p}-${i}`}
                      className={`flex min-w-[26px] items-center justify-center rounded-md px-1 font-mono text-[10px] font-bold shadow ${style.bg} ${style.height} ${style.text}`}
                    >
                      {formatNumber(p)}
                    </div>
                  );
                })
              )}
            </div>
            {/* Sleeve end */}
            <div className="h-3 w-10 rounded-r bg-[#4B5563]" />
          </div>

          <div className="mt-4 flex items-center justify-between text-xs border-t border-[#272B36] pt-3">
            <span className="text-[#9CA3AF]">
              Por lado:{' '}
              <strong className="font-mono text-[#F3F4F6] tabular-nums">
                {formatNumber(result.weightPerSide)} {unit}
              </strong>
            </span>
            <span className="text-[#9CA3AF]">
              Total real:{' '}
              <strong className="font-mono text-[#22C55E] tabular-nums">
                {formatNumber(result.achievedTotal)} {unit}
              </strong>
            </span>
          </div>

          {result.remainderTotal > 0 && (
            <p className="mt-2 rounded-lg bg-[#F5A623]/10 px-2.5 py-1.5 text-xs text-[#F5A623]">
              Faltan {formatNumber(result.remainderTotal)} {unit} exactos con tus discos disponibles.
            </p>
          )}
        </div>

        {onApplyWeight && (
          <button
            type="button"
            onClick={() => {
              onApplyWeight(result.achievedTotal);
              onClose();
            }}
            className="min-h-[48px] w-full rounded-2xl bg-[#F5A623] text-sm font-bold text-[#0B0C0F] active:scale-[0.98]"
          >
            Aplicar {formatNumber(result.achievedTotal)} {unit} a la serie
          </button>
        )}
      </div>
    </div>
  );
};
