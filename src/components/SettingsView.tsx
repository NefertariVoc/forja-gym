import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  HardDriveDownload,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AppSettings,
  CatalogExercise,
  Routine,
  WorkoutSession,
} from '../types/workout';
import {
  clearAllData,
  exportBackup,
  exportSessionsCSV,
  importBackup,
} from '../db/storage';
import { cacheExerciseImages, getCachedMediaCount } from '../utils/feedback';
import { formatDuration, getExerciseImageUrl } from '../utils/metrics';

interface SettingsViewProps {
  settings: AppSettings;
  routines: Routine[];
  sessions: WorkoutSession[];
  catalogMap: Map<string, CatalogExercise>;
  onUpdateSettings: (next: AppSettings) => void;
  onReloadAllData: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  routines,
  sessions,
  catalogMap,
  onUpdateSettings,
  onReloadAllData,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [cachedCount, setCachedCount] = useState<number>(0);
  const [cachingState, setCachingState] = useState<{
    active: boolean;
    done: number;
    total: number;
    message: string;
  }>({ active: false, done: 0, total: 0, message: '' });
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [showIphoneGuide, setShowIphoneGuide] = useState(true);

  useEffect(() => {
    void getCachedMediaCount().then(setCachedCount);
  }, []);

  const flash = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(''), 3500);
  };

  const handleDownloadRoutineImages = async () => {
    const urls: string[] = [];
    for (const r of routines) {
      for (const re of r.exercises) {
        const ex = catalogMap.get(re.exerciseId);
        if (ex && !ex.isCustom) {
          for (const img of ex.images) {
            urls.push(getExerciseImageUrl(img));
          }
        }
      }
    }
    if (urls.length === 0) {
      flash('No hay imágenes de rutinas para cachear.');
      return;
    }
    setCachingState({ active: true, done: 0, total: urls.length, message: 'Descargando...' });
    const res = await cacheExerciseImages(urls, (done, total) => {
      setCachingState({
        active: true,
        done,
        total,
        message: `Descargando ${done}/${total}...`,
      });
    });
    const count = await getCachedMediaCount();
    setCachedCount(count);
    setCachingState({
      active: false,
      done: res.cached,
      total: urls.length,
      message: `Listo: ${res.cached} fotos guardadas${res.failed ? ` (${res.failed} fallaron)` : ''}.`,
    });
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = async () => {
    const payload = await exportBackup();
    const date = new Date().toISOString().slice(0, 10);
    triggerDownload(
      JSON.stringify(payload, null, 2),
      `forja-backup-${date}.json`,
      'application/json'
    );
    flash('Backup JSON descargado.');
  };

  const handleExportCSV = () => {
    const csv = exportSessionsCSV(
      sessions,
      (id) => catalogMap.get(id)?.nameEs ?? id,
      settings.unit
    );
    const date = new Date().toISOString().slice(0, 10);
    triggerDownload(csv, `forja-historial-${date}.csv`, 'text/csv;charset=utf-8');
    flash('Historial CSV descargado.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const replace = window.confirm(
        'Pulsa Aceptar para REEMPLAZAR todos tus datos por el backup, o Cancelar para FUSIONARLOS.'
      );
      const res = await importBackup(text, replace ? 'replace' : 'merge');
      await onReloadAllData();
      flash(
        `Importado: ${res.routines} rutinas, ${res.sessions} sesiones, ${res.customExercises} ejercicios.`
      );
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Error al importar el backup.');
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = async () => {
    if (!window.confirm('¿Borrar TODOS tus datos locales? Haz un backup JSON antes si los necesitas.')) {
      return;
    }
    await clearAllData();
    await onReloadAllData();
    flash('Datos reiniciados.');
  };

  const ToggleRow: React.FC<{
    label: string;
    desc: string;
    value: boolean;
    onChange: (v: boolean) => void;
  }> = ({ label, desc, value, onChange }) => (
    <div className="flex items-center justify-between gap-3 py-3">
      <div>
        <p className="text-sm font-semibold text-[#F3F4F6]">{label}</p>
        <p className="text-xs text-[#9CA3AF]">{desc}</p>
      </div>
      <button
        type="button"
        onClick={() => onChange(!value)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
          value ? 'bg-[#F5A623]' : 'bg-[#272B36]'
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-transform ${
            value ? 'left-6' : 'left-1'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-lg px-4 pt-4 pb-28 space-y-4 safe-top">
      <div>
        <h1 className="text-2xl font-bold text-[#F3F4F6]">Ajustes</h1>
        <p className="text-xs text-[#9CA3AF]">Preferencias locales, fotos offline y backups</p>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/15 px-3.5 py-2.5 text-xs font-semibold text-[#22C55E]">
          {statusMsg}
        </div>
      )}

      {/* Training preferences */}
      <div className="rounded-2xl border border-[#272B36] bg-[#13151A] px-4 py-3 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF]">
          Entrenamiento
        </h2>

        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-[#F3F4F6]">Unidad de peso</span>
          <div className="flex rounded-xl border border-[#272B36] bg-[#0B0C0F] p-0.5">
            {(['kg', 'lb'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, unit: u })}
                className={`rounded-lg px-3.5 py-1.5 font-mono text-xs font-bold ${
                  settings.unit === u ? 'bg-[#F5A623] text-[#0B0C0F]' : 'text-[#9CA3AF]'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-[#F3F4F6]">Salto rápido</span>
          <div className="flex gap-1">
            {([1.25, 2.5, 5] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, weightStep: st })}
                className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold ${
                  settings.weightStep === st
                    ? 'border-[#F5A623] bg-[#F5A623]/20 text-[#F5A623]'
                    : 'border-[#272B36] bg-[#0B0C0F] text-[#9CA3AF]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-[#F3F4F6]">Descanso base</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  defaultRestSeconds: Math.max(30, settings.defaultRestSeconds - 15),
                })
              }
              className="h-8 w-8 rounded-lg bg-[#1B1E26] font-mono font-bold text-[#F3F4F6]"
            >
              -
            </button>
            <span className="w-12 text-center font-mono text-sm font-bold text-[#F5A623]">
              {formatDuration(settings.defaultRestSeconds)}
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  defaultRestSeconds: Math.min(360, settings.defaultRestSeconds + 15),
                })
              }
              className="h-8 w-8 rounded-lg bg-[#1B1E26] font-mono font-bold text-[#F3F4F6]"
            >
              +
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#272B36]/60 border-t border-[#272B36]/60">
          <ToggleRow
            label="Auto-iniciar descanso"
            desc="Arranca al marcar una serie de trabajo como completada"
            value={settings.autoStartRest}
            onChange={(v) => onUpdateSettings({ ...settings, autoStartRest: v })}
          />
          <ToggleRow
            label="Sonido"
            desc="Aviso sonoro al terminar el descanso"
            value={settings.soundEnabled}
            onChange={(v) => onUpdateSettings({ ...settings, soundEnabled: v })}
          />
          <ToggleRow
            label="Vibración"
            desc="Feedback táctil si el navegador lo permite"
            value={settings.vibrationEnabled}
            onChange={(v) => onUpdateSettings({ ...settings, vibrationEnabled: v })}
          />
          <ToggleRow
            label="Mantener pantalla encendida"
            desc="Evita que se apague durante el entrenamiento"
            value={settings.wakeLockEnabled}
            onChange={(v) => onUpdateSettings({ ...settings, wakeLockEnabled: v })}
          />
        </div>
      </div>

      {/* Offline images */}
      <div className="rounded-2xl border border-[#272B36] bg-[#13151A] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#F3F4F6]">Fotos offline de tus rutinas</h2>
            <p className="text-xs text-[#9CA3AF]">
              Cacheadas actualmente: <strong className="text-[#F5A623]">{cachedCount}</strong> fotos
            </p>
          </div>
          <HardDriveDownload className="h-5 w-5 text-[#F5A623] shrink-0" />
        </div>
        <button
          type="button"
          disabled={cachingState.active}
          onClick={() => void handleDownloadRoutineImages()}
          className="min-h-[44px] w-full rounded-xl bg-[#F5A623]/15 border border-[#F5A623]/40 text-xs font-bold text-[#F5A623] disabled:opacity-60 active:scale-[0.98]"
        >
          {cachingState.active
            ? cachingState.message
            : 'Descargar fotos de mis rutinas (Offline)'}
        </button>
        {cachingState.total > 0 && (
          <div className="space-y-1">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1B1E26]">
              <div
                className="h-full bg-[#F5A623] transition-all"
                style={{ width: `${(cachingState.done / cachingState.total) * 100}%` }}
              />
            </div>
            <p className="text-[11px] text-[#9CA3AF]">{cachingState.message}</p>
          </div>
        )}
      </div>

      {/* Backup & Restore */}
      <div className="rounded-2xl border border-[#272B36] bg-[#13151A] p-4 space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF]">
          Copias de seguridad (Local)
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleExportJSON()}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#272B36] bg-[#1B1E26] text-xs font-semibold text-[#F3F4F6] active:scale-95"
          >
            <Download className="h-4 w-4 text-[#F5A623]" /> Backup JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#272B36] bg-[#1B1E26] text-xs font-semibold text-[#F3F4F6] active:scale-95"
          >
            <Upload className="h-4 w-4 text-[#38BDF8]" /> Restaurar
          </button>
        </div>
        <button
          type="button"
          onClick={handleExportCSV}
          className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#272B36] bg-[#0B0C0F] text-xs font-semibold text-[#D1D5DB] active:scale-95"
        >
          <FileSpreadsheet className="h-4 w-4 text-[#22C55E]" /> Exportar historial CSV
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          onChange={(e) => void handleImportFile(e)}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => void handleReset()}
          className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-[#EF4444]/80 active:text-[#EF4444]"
        >
          <Trash2 className="h-3.5 w-3.5" /> Borrar todos los datos locales
        </button>
      </div>

      {/* iPhone install guide */}
      <div className="rounded-2xl border border-[#272B36] bg-[#13151A] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowIphoneGuide((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left"
        >
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#F5A623]" />
            <span className="text-sm font-bold text-[#F3F4F6]">
              Cómo instalar en tu iPhone
            </span>
          </div>
          {showIphoneGuide ? (
            <ChevronUp className="h-4 w-4 text-[#9CA3AF]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#9CA3AF]" />
          )}
        </button>
        {showIphoneGuide && (
          <div className="border-t border-[#272B36] px-4 py-3 text-xs leading-relaxed text-[#D1D5DB] space-y-2">
            <p>
              <strong>Opción recomendada (fuera de casa + offline real):</strong> sube la
              carpeta <code className="rounded bg-[#0B0C0F] px-1 text-[#F5A623]">dist/</code>{' '}
              gratis a Cloudflare Pages o Netlify Drop (te da un enlace HTTPS).
            </p>
            <ol className="list-decimal pl-4 space-y-1 text-[#9CA3AF]">
              <li>Abre ese enlace en <strong className="text-[#F3F4F6]">Safari</strong> en tu iPhone.</li>
              <li>Pulsa el botón <strong className="text-[#F3F4F6]">Compartir</strong> (cuadro con flecha).</li>
              <li>Elige <strong className="text-[#F3F4F6]">"Añadir a pantalla de inicio"</strong>.</li>
              <li>Ábrela desde el icono FORJA y descarga las fotos de tus rutinas aquí arriba.</li>
            </ol>
            <p className="text-[11px] text-[#6B7280]">
              Nota iOS: con la pantalla bloqueada el temporizador recalcula el tiempo exacto al volver usando la hora real. Activa "Mantener pantalla encendida" para ver el reloj continuo.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
