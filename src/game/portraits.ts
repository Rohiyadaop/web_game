import { CharacterId } from './types';

export interface CharacterPortraitInfo {
  imageUrl: string | null;
  gradientFrom: string;
  gradientTo: string;
  monogram: string;
  motif: 'flame' | 'disc' | 'moon' | 'crown';
}

export const CHARACTER_PORTRAITS: Record<CharacterId, CharacterPortraitInfo> = {
  scout: {
    imageUrl: '/src/assets/images/portrait_scout_1798910369796.jpg',
    gradientFrom: '#0c2340',
    gradientTo: '#090d14',
    monogram: 'SC',
    motif: 'flame',
  },
  elvish: {
    imageUrl: '/src/assets/images/portrait_elvish_1798910370740.jpg',
    gradientFrom: '#3d2809',
    gradientTo: '#0c0b09',
    monogram: 'EY',
    motif: 'crown',
  },
  yungdsa: {
    imageUrl: '/src/assets/images/portrait_yungdsa_1798910372131.jpg',
    gradientFrom: '#450a0a',
    gradientTo: '#0c0909',
    monogram: 'YD',
    motif: 'disc',
  },
  quazi: {
    imageUrl: '/src/assets/images/portrait_quazi_1798910370207.jpg',
    gradientFrom: '#063326',
    gradientTo: '#080e0c',
    monogram: 'QZ',
    motif: 'moon',
  },
  lovegill: {
    imageUrl: '/src/assets/images/portrait_lovegill_1798910370477.jpg',
    gradientFrom: '#4a1c06',
    gradientTo: '#0d0907',
    monogram: 'LG',
    motif: 'flame',
  },
  munawar: {
    imageUrl: '/src/assets/images/portrait_munawar_1798910372747.jpg',
    gradientFrom: '#2e1065',
    gradientTo: '#0b0812',
    monogram: 'MF',
    motif: 'disc',
  },
  abhishek: {
    imageUrl: null,
    gradientFrom: '#4c0519',
    gradientTo: '#0f080a',
    monogram: 'AB',
    motif: 'flame',
  },
  mcstan: {
    imageUrl: null,
    gradientFrom: '#3b0764',
    gradientTo: '#0b0812',
    monogram: 'MS',
    motif: 'disc',
  },
  kalashadow: {
    imageUrl: null,
    gradientFrom: '#27200d',
    gradientTo: '#070709',
    monogram: 'KS',
    motif: 'moon',
  },
  apexlegend: {
    imageUrl: null,
    gradientFrom: '#452c07',
    gradientTo: '#0c0906',
    monogram: 'AL',
    motif: 'crown',
  },
};
