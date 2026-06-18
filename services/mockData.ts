import { Hymn, Speaker } from '../types';

let hymns: Hymn[] = [
  { id: 1, number: 4, title: 'Bandera de Sión', assignedDate: null, order: null },
  { id: 2, number: 17, title: 'Oh, está todo bien', assignedDate: null, order: null },
  { id: 3, number: 3, title: 'Ya regocijemos', assignedDate: null, order: null },
  { id: 4, number: 89, title: 'Para siempre Dios esté con vos', assignedDate: null, order: null },
  { id: 5, number: 118, title: 'Asombro me da', assignedDate: null, order: null },
  { id: 6, number: 126, title: 'Cantan santos ángeles', assignedDate: null, order: null },
  { id: 7, number: 2, title: 'El Espíritu de Dios', assignedDate: null, order: null },
  { id: 8, number: 5, title: 'Oh Dios de Israel', assignedDate: null, order: null },
  { id: 9, number: 6, title: 'Israel Jesús os llama', assignedDate: null, order: null },
  { id: 10, number: 10, title: 'Te damos Señor nuestras gracias', assignedDate: null, order: null },
  { id: 11, number: 14, title: 'La oración del Profeta', assignedDate: null, order: null },
  { id: 12, number: 24, title: 'El alba ya rompe', assignedDate: null, order: null },
  { id: 13, number: 26, title: 'Hijos del Señor venid', assignedDate: null, order: null },
  { id: 14, number: 28, title: 'Himno de Batalla de la república', assignedDate: null, order: null },
  { id: 15, number: 38, title: 'Santos avanzad', assignedDate: null, order: null },
  { id: 16, number: 104, title: 'Oh Dios eterno Padre', assignedDate: null, order: null },
  { id: 17, number: 108, title: 'Mansos reverentes hoy', assignedDate: null, order: null },
  { id: 18, number: 112, title: 'El Padre tanto no amó', assignedDate: null, order: null },
  { id: 19, number: 116, title: 'Jesús en la corte celestial', assignedDate: null, order: null },
  { id: 20, number: 120, title: 'Tan humilde al nacer', assignedDate: null, order: null },
  { id: 21, number: 119, title: 'En un lejano cerro fue', assignedDate: null, order: null },
  { id: 22, number: 103, title: 'La Santa Cena', assignedDate: null, order: null },
  { id: 23, number: 123, title: '¡Regocijad! Jesús nació', assignedDate: null, order: null },
  { id: 24, number: 124, title: 'Venid adoremos', assignedDate: null, order: null },
  { id: 25, number: 126, title: 'Cantan santos Ángeles', assignedDate: null, order: null },
];

let speakers: Speaker[] = [
    { id: 1, name: 'Sara de Escobar', topic: 'La Fe', assignedDate: null, order: null, sexo: 'Mujer', link: null },
    { id: 2, name: 'Gilmer Sazo', topic: 'El Arrepentimiento', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 3, name: 'Scarlet de Barahona', topic: 'El Servicio', assignedDate: null, order: null, sexo: 'Mujer', link: null },
    { id: 4, name: 'Brayan Paau', topic: 'La Oración', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 5, name: 'Israel Lopez', topic: 'Buscar de los mejores libros', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 6, name: 'Mateo Cuestas', topic: 'Tú eres el Cristo', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 7, name: 'Edwin Colindres', topic: 'El plan de la misericordia', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 8, name: 'Pablo Franco', topic: 'Nuestro sistema de guía celestial', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 9, name: 'Ronaldo Ordoñez', topic: 'La adoración', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 10, name: 'Hillary de Subuyuj', topic: 'Los tiempos de la restauración de todas las cosas', assignedDate: null, order: null, sexo: 'Mujer', link: null },
    { id: 11, name: 'Esteban Zamora', topic: 'Participar para prepararse para el regreso de Cristo', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 12, name: 'Jorge Mario Subuyuj', topic: 'Su arrepentimiento no es una carga', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 13, name: 'Marta Subuyuj', topic: 'Las Escrituras', assignedDate: null, order: null, sexo: 'Mujer', link: null },
    { id: 14, name: 'Carlos Gómez', topic: 'Las Escrituras', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 15, name: 'Jared Calderón', topic: 'Las Escrituras', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 16, name: 'Oscar Hernandez', topic: 'Las Escrituras', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 17, name: 'Ludwin Escobar', topic: 'Las Escrituras', assignedDate: null, order: null, sexo: 'Hombre', link: null },
    { id: 18, name: 'Isabel Rivas', topic: 'Las Escrituras', assignedDate: null, order: null, sexo: 'Mujer', link: null },
    { id: 19, name: 'Bayardo Barahona', topic: 'Las Escrituras', assignedDate: null, order: null, sexo: 'Hombre', link: null },
];

// Simulate API delay
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

export const hymnService = {
  getHymns: async (): Promise<Hymn[]> => {
    await delay(200);
    return [...hymns];
  },
  updateHymn: async (id: number, updates: Partial<Omit<Hymn, 'id'>>): Promise<Hymn> => {
    await delay(100);
    const hymnIndex = hymns.findIndex(h => h.id === id);
    if (hymnIndex > -1) {
      hymns[hymnIndex] = { ...hymns[hymnIndex], ...updates };
      return hymns[hymnIndex];
    }
    throw new Error('Hymn not found');
  },
};

export const speakerService = {
    getSpeakers: async (): Promise<Speaker[]> => {
        await delay(200);
        return [...speakers];
    },
    updateSpeaker: async (id: number, updates: Partial<Omit<Speaker, 'id'>>): Promise<Speaker> => {
        await delay(100);
        const speakerIndex = speakers.findIndex(s => s.id === id);
        if (speakerIndex > -1) {
            speakers[speakerIndex] = { ...speakers[speakerIndex], ...updates };
            return speakers[speakerIndex];
        }
        throw new Error('Speaker not found');
    }
}
