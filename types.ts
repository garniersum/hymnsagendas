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
  created_at?: string;
  updated_at?: string;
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
  created_at?: string;
  updated_at?: string;
}

export interface AssignedHymn extends Hymn {
  assignedDate: string | null;
  order: HymnOrder | null;
}

export interface AssignedSpeaker extends Speaker {
  assignedDate: string | null;
  order: SpeakerOrder | null;
}

export interface Agenda {
  id: number;
  date: string;
  conducting: string | null;
  presiding: string | null;
  meeting_type: string | null;
  is_barrio: boolean;
  is_rama: boolean;
  is_estaca: boolean;
  is_distrito: boolean;
  asuntos_barrio: boolean;
  asuntos_estaca: boolean;
  domingo_testimonios: boolean;
  tip: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AgendaHymn {
  id: number;
  agenda_id: number;
  hymn_id: number;
  order: HymnOrder | null;
  hymn?: Hymn;
  created_at?: string;
  updated_at?: string;
}

export interface AgendaSpeaker {
  id: number;
  agenda_id: number;
  speaker_id: number;
  order: SpeakerOrder | null;
  speaker?: Speaker;
  created_at?: string;
  updated_at?: string;
}
