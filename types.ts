export type Page = 'inicio' | 'himnos' | 'discursantes' | 'agenda';

export const HYMN_ORDERS = [
    'Primer himno',
    'Sacramental',
    'Intermedio o número especial',
    'Himno final'
] as const;

export type HymnOrder = typeof HYMN_ORDERS[number];

export interface Hymn {
  id: number;
  number: number;
  title: string;
  assignedDate: string | null;
  order: HymnOrder | null;
}

export const SPEAKER_ORDERS = [1, 2, 3, 4, 5, 6] as const;
export type SpeakerOrder = typeof SPEAKER_ORDERS[number];

export type Sexo = 'Hombre' | 'Mujer';

export interface Speaker {
  id: number;
  name: string;
  topic: string | null;
  assignedDate: string | null;
  order: SpeakerOrder | null;
  sexo: Sexo;
  link?: string | null;
}
