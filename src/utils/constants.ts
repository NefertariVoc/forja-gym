import type { SetType } from '../types/workout';

export interface SetTypeMeta {
  type: SetType;
  code: string;
  label: string;
  shortLabel: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
}

export const SET_TYPES: Record<SetType, SetTypeMeta> = {
  normal: {
    type: 'normal',
    code: '',
    label: 'Normal',
    shortLabel: 'Normal',
    textClass: 'text-[#F3F4F6]',
    bgClass: 'bg-[#1B1E26]',
    borderClass: 'border-[#272B36]',
  },
  warmup: {
    type: 'warmup',
    code: 'W',
    label: 'Calentamiento',
    shortLabel: 'Calent.',
    textClass: 'text-[#38BDF8]',
    bgClass: 'bg-[#38BDF8]/15',
    borderClass: 'border-[#38BDF8]/40',
  },
  drop: {
    type: 'drop',
    code: 'D',
    label: 'Drop Set',
    shortLabel: 'Drop',
    textClass: 'text-[#A78BFA]',
    bgClass: 'bg-[#A78BFA]/15',
    borderClass: 'border-[#A78BFA]/40',
  },
  failure: {
    type: 'failure',
    code: 'F',
    label: 'Al Fallo',
    shortLabel: 'Fallo',
    textClass: 'text-[#EF4444]',
    bgClass: 'bg-[#EF4444]/15',
    borderClass: 'border-[#EF4444]/40',
  },
  myo: {
    type: 'myo',
    code: 'M',
    label: 'Myo-rep',
    shortLabel: 'Myo',
    textClass: 'text-[#F5A623]',
    bgClass: 'bg-[#F5A623]/15',
    borderClass: 'border-[#F5A623]/40',
  },
};

export const SET_TYPE_LIST: SetType[] = ['normal', 'warmup', 'drop', 'failure', 'myo'];

export const TEMPO_PRESETS = ['3-1-1-0', '2-0-1-0', '3-0-1-0', '4-1-1-0', '2-2-1-0', '3-2-1-1'];

export const REST_PRESETS = [45, 60, 75, 90, 120, 150, 180, 240];

export const ROUTINE_COLORS = ['#F5A623', '#38BDF8', '#22C55E', '#A78BFA', '#FB7185', '#14B8A6'];

export const SUPERSET_COLORS = ['#F5A623', '#38BDF8', '#A78BFA', '#22C55E', '#FB7185'];

export const MUSCLE_GROUPS = [
  'Pecho',
  'Dorsales',
  'Espalda Media',
  'Lumbar',
  'Hombros',
  'Trapecio',
  'Bíceps',
  'Tríceps',
  'Antebrazos',
  'Cuádriceps',
  'Isquiotibiales',
  'Glúteos',
  'Aductores',
  'Abductores',
  'Gemelos',
  'Abdominales',
  'Cuello',
];

export const EQUIPMENT_OPTIONS = [
  'Barra',
  'Mancuernas',
  'Máquina',
  'Polea',
  'Peso Corporal',
  'Barra Z',
  'Kettlebell',
  'Bandas',
  'Fitball',
  'Rodillo',
  'Balón Medicinal',
  'Otro',
];
