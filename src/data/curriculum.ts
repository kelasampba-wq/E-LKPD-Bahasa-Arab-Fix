import { DarsId, DarsInfo, DarsLevelContent, LevelId, MaharahId } from '../types/elkpd';
import { DARS1_CONTENT, DARS1_INFO } from './dars1';
import { DARS2_CONTENT, DARS2_INFO } from './dars2';
import { DARS3_CONTENT, DARS3_INFO } from './dars3';

export const DARS_LIST: DarsInfo[] = [DARS1_INFO, DARS2_INFO, DARS3_INFO];

export const CURRICULUM_BY_DARS: Record<DarsId, Record<LevelId, DarsLevelContent>> = {
  1: DARS1_CONTENT,
  2: DARS2_CONTENT,
  3: DARS3_CONTENT,
};

export const LEVEL_META: Record<
  LevelId,
  {
    id: LevelId;
    label: string;
    arabicLabel: string;
    description: string;
    bgClass: string;
    borderClass: string;
    textClass: string;
    softBgClass: string;
    accentHex: string;
  }
> = {
  low: {
    id: 'low',
    label: 'Low',
    arabicLabel: 'المُسْتَوَى الْمُنْخَفِضُ',
    description: 'Kosakata dasar berharakat penuh, audio pendek, dan bimbingan langkah demi langkah.',
    bgClass: 'bg-sky-100',
    borderClass: 'border-sky-300',
    textClass: 'text-sky-900',
    softBgClass: 'bg-sky-50',
    accentHex: '#0284C7',
  },
  middle: {
    id: 'middle',
    label: 'Middle',
    arabicLabel: 'المُسْتَوَى الْمُتَوَسِّطُ',
    description: 'Dialog & teks situasional lebih beragam, latihan pemahaman inti dan paragraf pendek.',
    bgClass: 'bg-emerald-100',
    borderClass: 'border-emerald-300',
    textClass: 'text-emerald-900',
    softBgClass: 'bg-emerald-50',
    accentHex: '#059669',
  },
  high: {
    id: 'high',
    label: 'High',
    arabicLabel: 'المُسْتَوَى الْمُرْتَفِعُ',
    description: 'Wacana kompleks, penalaran kesimpulan & sebab-akibat, dialog argumentatif, dan menulis paragraf utuh.',
    bgClass: 'bg-orange-100',
    borderClass: 'border-orange-300',
    textClass: 'text-orange-900',
    softBgClass: 'bg-orange-50',
    accentHex: '#EA580C',
  },
};

export const MAHARAH_META: Record<
  MaharahId,
  {
    id: MaharahId;
    arabicTitle: string;
    indonesianTitle: string;
    subtitle: string;
    evalCountLabel: string;
    colorBg: string;
    colorText: string;
  }
> = {
  istima: {
    id: 'istima',
    arabicTitle: 'مَهَارَةُ الِاسْتِمَاعِ',
    indonesianTitle: "Istima' (Menyimak)",
    subtitle: 'Mendengarkan pelafalan & memahami audio bahasa Arab',
    evalCountLabel: '5 soal × 20 poin',
    colorBg: 'bg-sky-50',
    colorText: 'text-sky-800',
  },
  kalam: {
    id: 'kalam',
    arabicTitle: 'مَهَارَةُ الْكَلَامِ',
    indonesianTitle: 'Kalam (Berbicara)',
    subtitle: 'Hiwar interaktif dengan AI & mikrofon berbahasa Arab',
    evalCountLabel: '2 tugas hiwar × 50 poin',
    colorBg: 'bg-amber-50',
    colorText: 'text-amber-800',
  },
  qiraah: {
    id: 'qiraah',
    arabicTitle: 'مَهَارَةُ الْقِرَاءَةِ',
    indonesianTitle: 'Qiraah (Membaca)',
    subtitle: 'Membaca teks berharakat & latihan pemahaman',
    evalCountLabel: '5 soal × 20 poin',
    colorBg: 'bg-emerald-50',
    colorText: 'text-emerald-800',
  },
  kitabah: {
    id: 'kitabah',
    arabicTitle: 'مَهَارَةُ الْكِتَابَةِ',
    indonesianTitle: 'Kitabah (Menulis)',
    subtitle: 'Menulis kosakata, menyusun kalimat & paragraf Arab',
    evalCountLabel: '2 tugas menulis × 50 poin',
    colorBg: 'bg-rose-50',
    colorText: 'text-rose-800',
  },
};

export function getDarsInfo(darsId: DarsId): DarsInfo {
  return DARS_LIST.find((d) => d.id === darsId) || DARS1_INFO;
}

export function getDarsLevelContent(darsId: DarsId, level: LevelId): DarsLevelContent {
  return CURRICULUM_BY_DARS[darsId][level];
}
