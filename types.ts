export type Page = 'settings' | 'himnos' | 'discursantes' | 'agenda';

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
  collection_id: number | null;
  topic_id: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface HymnWithRelations extends Hymn {
  collection: string | null;
  topic: string | null;
}

export const SPEAKER_ORDERS = [1, 2, 3, 4, 5, 6] as const;
export type SpeakerOrder = typeof SPEAKER_ORDERS[number];

export type Sexo = 'Hombre' | 'Mujer';

export interface Speaker {
  id: number;
  name: string;
  sexo: Sexo;
  created_at?: string;
  updated_at?: string;
}

export interface AssignedHymn extends HymnWithRelations {
  assignedDate: string | null;
  order: HymnOrder | null;
}

export interface AssignedSpeaker extends Speaker {
  assignedDate: string | null;
  order: SpeakerOrder | null;
  topic: string | null;
  link: string | null;
}

export interface Leader {
  id: number;
  name: string;
  role: string | null;
  owner_id?: string | null;
  unit_scope?: 'unit' | 'stake' | null;
  is_active: boolean;
  effective_from?: string | null;
  relieved_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface HymnCollection {
  id: number;
  collection: string;
  created_at?: string;
  updated_at?: string;
}

export interface HymnTopic {
  id: number;
  topic: string;
  created_at?: string;
  updated_at?: string;
}

export interface AppSettings {
  id: number;
  owner_id?: string | null;
  default_unit_type: 'barrio' | 'rama' | 'estaca' | 'distrito';
  barrio_name: string | null;
  stake_name: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Agenda {
  id: number;
  date: string;
  conducting_id: number | null;
  presiding_id: number | null;
  meeting_type: string | null;
  unit_type: 'barrio' | 'rama' | 'estaca' | 'distrito' | null;
  asuntos_barrio: boolean;
  asuntos_estaca: boolean;
  domingo_testimonios: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AgendaWithLeaders extends Agenda {
  conducting_leader?: Leader;
  presiding_leader?: Leader;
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
  topic: string | null;
  link: string | null;
  speaker?: Speaker;
  created_at?: string;
  updated_at?: string;
}
