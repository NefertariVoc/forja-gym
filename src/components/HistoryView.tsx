import React, { useMemo, useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, Trash2, TrendingUp, Trophy } from 'lucide-react';
import type { CatalogExercise, WorkoutSession } from '../types/workout';
import {
  calculateSessionSummary,
  formatDuration,
  formatNumber,
  formatRelativeDate,
  getExerciseProgressSeries,
  getHistoricalBestStats,
} from '../utils/metrics';
import { SET_TYPES } from '../utils/constants';

interface HistoryViewProps {
  history: WorkoutSession[];
  catalogMap: Map<string, CatalogExercise>;
  unit: 'kg' | 'lb';
  onDeleteSession: (id: string) => void;
}

type MetricKey = 'estimated1RM' | 'maxWeight' | 'totalVolume';

const SimpleLineChart: React.FC<{
  data: { label: string; value: number }[];
  color: string;
  unit: string;
}> = ({ data, color, unit }) => {
  if (data.length === 0) {
    return (
      <div className="flex h-36 items-center justify-center text-xs text-[#6B7280]">
        Sin datos suficientes
      </div>
    );
  }

  const width = 320;
  const height = 135;
  const padX = 16;
  const padY = 18;

  const vals = data.map((d) => d.value);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const range = maxVal - minVal || 1;

  const points = data.map((d, i) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = height - padY - ((d.value - minVal) / range) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible">
      <defs>
        <linearGradient id={`grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <line
        x1={padX}
        y1={height - padY}
        x2={width - padX}
        y2={height - padY}
        stroke="#272B36"
        strokeWidth="1"
      />
      <path d={areaPath} fill={`url(#grad-${color.replace('#', '')})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {points.map((p, idx) => (
        <g key={idx}>
          <circle cx={p.x} cy={p.y} r="3.5" fill="#0B0C0F" stroke={color} strokeWidth="2" />
          {(idx === points.length - 1 || idx === 0) && (
            <text
              x={p.x}
              y={p.y - 8}
              textAnchor={idx === 0 && points.length > 1 ? 'start' : idx === points.length - 1 && points.length > 1 ? 'end' : 'middle'}
              fill="#F3F4F6"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
            >
              {formatNumber(p.value)} {unit}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
};

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  catalogMap,
  unit,
  onDeleteSession,
}) => {
  const [subTab, setSubTab] = useState<'sessions' | 'progress'>('sessions');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedExId, setSelectedExId] = useState<string>('');
  const [metric, setMetric] = useState<MetricKey>('estimated1RM');

  const completed = useMemo(
    () =>
      [...history]
        .filter((s) => s.finishedAt !== null)
        .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0)),
    [history]
  );

  const trainedExerciseIds = useMemo(() => {
    const counts = new Map<string, number>();
    for (const sess of completed) {
      for (const ex of sess.exercises) {
        if (ex.sets.some((st) => st.completed && st.type !== 'warmup')) {
          counts.set(ex.exerciseId, (counts.get(ex.exerciseId) ?? 0) + 1);
        }
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id);
  }, [completed]);

  const activeExId = selectedExId || trainedExerciseIds[0] || '';
  const series = useMemo(
    () => (activeExId ? getExerciseProgressSeries(activeExId, completed) : []),
    [activeExId, completed]
  );
  const best = useMemo(
    () => (activeExId ? getHistoricalBestStats(activeExId, completed) : null),
    [activeExId, completed]
  );

  const totalVolumeAll = useMemo(
    () => completed.reduce((acc, s) => acc + calculateSessionSummary(s).totalVolume, 0),
    [completed]
  );

  return (
    <div className="mx-auto max-w-lg px-4 pt-4 pb-28 space-y-4 safe-top">
      <div>
        <h1 className="text-2xl font-bold text-[#F3F4F6]">Historial</h1>
        <p className="text-xs text-[#9CA3AF]">
          {completed.length} {completed.length === 1 ? 'sesión' : 'sesiones'} · {formatNumber(totalVolumeAll)} {unit} acumulados
        </p>
      </div>

      {/* Sub-tab switch */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#272B36] bg-[#13151A] p-1">
        <button
          type="button"
          onClick={() => setSubTab('sessions')}
          className={`min-h-[38px] rounded-xl text-xs font-bold transition-colors ${
            subTab === 'sessions'
              ? 'bg-[#F5A623] text-[#0B0C0F]'
              : 'text-[#9CA3AF]'
          }`}
        >
          Sesiones
        </button>
        <button
          type="button"
          onClick={() => setSubTab('progress')}
          className={`min-h-[38px] rounded-xl text-xs font-bold transition-colors ${
            subTab === 'progress'
              ? 'bg-[#F5A623] text-[#0B0C0F]'
              : 'text-[#9CA3AF]'
          }`}
        >
          Progreso & PRs
        </button>
      </div>

      {subTab === 'sessions' ? (
        completed.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#272B36] bg-[#13151A] p-10 text-center">
            <Calendar className="mx-auto h-8 w-8 text-[#6B7280] mb-2" />
            <p className="text-sm font-semibold text-[#D1D5DB]">Sin entrenamientos aún</p>
            <p className="mt-1 text-xs text-[#6B7280]">
              Cuando termines una sesión aparecerá aquí con todas sus series.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {completed.map((sess) => {
              const sum = calculateSessionSummary(sess);
              const isOpen = expandedId === sess.id;
              return (
                <div
                  key={sess.id}
                  className="overflow-hidden rounded-2xl border border-[#272B36] bg-[#13151A]"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : sess.id)}
                    className="flex w-full items-center justify-between gap-3 p-4 text-left"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#F3F4F6]">{sess.name}</p>
                      <p className="mt-0.5 text-xs text-[#9CA3AF]">
                        {formatRelativeDate(sess.finishedAt ?? sess.startedAt)} ·{' '}
                        {formatDuration(sess.durationSeconds)} · {sum.completedWorkingSets}{' '}
                        {sum.completedWorkingSets === 1 ? 'serie' : 'series'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <p className="font-mono text-sm font-bold tabular-nums text-[#F5A623]">
                          {formatNumber(sum.totalVolume)} {unit}
                        </p>
                        {sum.prCount > 0 && (
                          <p className="flex items-center justify-end gap-0.5 text-[10px] font-bold text-[#22C55E]">
                            <Trophy className="h-3 w-3" /> {sum.prCount} PR
                          </p>
                        )}
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-[#9CA3AF]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#9CA3AF]" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#272B36] bg-[#0B0C0F]/60 px-4 py-3 space-y-3">
                      {sess.exercises.map((ex) => {
                        const cat = catalogMap.get(ex.exerciseId);
                        const doneSets = ex.sets.filter((s) => s.completed);
                        if (doneSets.length === 0) return null;
                        return (
                          <div key={ex.id}>
                            <p className="text-xs font-bold text-[#E5E7EB]">
                              {cat?.nameEs ?? ex.exerciseId}
                            </p>
                            <div className="mt-1 space-y-1">
                              {doneSets.map((s, idx) => {
                                const tm = SET_TYPES[s.type];
                                return (
                                  <div
                                    key={s.id}
                                    className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]"
                                  >
                                    <span className={`font-mono font-bold ${tm.textClass}`}>
                                      {tm.code || idx + 1}
                                    </span>
                                    <span className="font-mono tabular-nums text-[#F3F4F6]">
                                      {formatNumber(s.weight ?? 0)} {unit} × {s.reps ?? 0}
                                    </span>
                                    {s.rir !== null && (
                                      <span className="font-mono text-[10px] text-[#38BDF8]">
                                        RIR {s.rir}
                                      </span>
                                    )}
                                    {s.rpe !== null && (
                                      <span className="font-mono text-[10px] text-[#A78BFA]">
                                        RPE {s.rpe}
                                      </span>
                                    )}
                                    {s.tempo && (
                                      <span className="font-mono text-[10px] text-[#9CA3AF]">
                                        {s.tempo}
                                      </span>
                                    )}
                                    {(s.isPrWeight || s.isPr1RM || s.isPrVolume) && (
                                      <span className="text-[10px] font-bold text-[#22C55E]">
                                        🏆 PR
                                      </span>
                                    )}
                                    {s.note && (
                                      <span className="w-full pl-5 text-[11px] italic text-[#6B7280]">
                                        "{s.note}"
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                      <div className="flex justify-end border-t border-[#272B36]/60 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('¿Eliminar este entrenamiento del historial?')) {
                              onDeleteSession(sess.id);
                            }
                          }}
                          className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#EF4444]"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Eliminar sesión
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : trainedExerciseIds.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#272B36] bg-[#13151A] p-10 text-center">
          <TrendingUp className="mx-auto h-8 w-8 text-[#6B7280] mb-2" />
          <p className="text-sm font-semibold text-[#D1D5DB]">Sin gráficas todavía</p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Completa al menos un entrenamiento para ver tu evolución.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <select
            value={activeExId}
            onChange={(e) => setSelectedExId(e.target.value)}
            className="min-h-[46px] w-full rounded-2xl border border-[#272B36] bg-[#13151A] px-3 text-sm font-semibold text-[#F3F4F6] focus:border-[#F5A623] focus:outline-none"
          >
            {trainedExerciseIds.map((id) => (
              <option key={id} value={id}>
                {catalogMap.get(id)?.nameEs ?? id}
              </option>
            ))}
          </select>

          {best && (
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-[#272B36] bg-[#13151A] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">Máx peso</p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#F3F4F6]">
                  {formatNumber(best.maxWeight)} {unit}
                </p>
              </div>
              <div className="rounded-2xl border border-[#272B36] bg-[#13151A] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">1RM Est.</p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#22C55E]">
                  {formatNumber(best.max1RM)} {unit}
                </p>
              </div>
              <div className="rounded-2xl border border-[#272B36] bg-[#13151A] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">Vol. sesión</p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#F5A623]">
                  {formatNumber(best.maxSessionVolume)}
                </p>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[#272B36] bg-[#13151A] p-4 space-y-3">
            <div className="flex gap-1.5">
              {[
                { key: 'estimated1RM' as const, label: '1RM Est.', color: '#22C55E' },
                { key: 'maxWeight' as const, label: 'Peso máx.', color: '#F5A623' },
                { key: 'totalVolume' as const, label: 'Volumen', color: '#38BDF8' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setMetric(m.key)}
                  className={`flex-1 rounded-xl border py-1.5 text-xs font-semibold ${
                    metric === m.key
                      ? 'border-[#F5A623]/60 bg-[#1B1E26] text-[#F3F4F6]'
                      : 'border-[#272B36] bg-[#0B0C0F] text-[#9CA3AF]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <SimpleLineChart
              color={
                metric === 'estimated1RM'
                  ? '#22C55E'
                  : metric === 'maxWeight'
                  ? '#F5A623'
                  : '#38BDF8'
              }
              unit={unit}
              data={series.map((pt) => ({
                label: formatRelativeDate(pt.date),
                value: pt[metric],
              }))}
            />
          </div>
        </div>
      )}
    </div>
  );
};
