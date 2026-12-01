// Les couples de réponses proposés à la création d'un tapis.
// Chaque modèle donne le texte et le symbole des trois zones : à gauche (vert), au milieu, à droite (rouge).

import type { SymbolesZones, TextesZones } from './types'

/** Les paires de symboles, aussi proposées quand on écrit ses propres réponses. */
export const JEUX_SYMBOLES = {
  pouces: { aime: 'pouceHaut', neSaisPas: 'question', aimePas: 'pouceBas' },
  coeurs: { aime: 'coeur', neSaisPas: 'question', aimePas: 'coeurBarre' },
  autorise: { aime: 'coche', neSaisPas: 'question', aimePas: 'interdit' },
  oui: { aime: 'coche', neSaisPas: 'question', aimePas: 'croix' },
  etoiles: { aime: 'etoile', neSaisPas: 'demiEtoile', aimePas: 'etoileVide' },
  visages: { aime: 'visageContent', neSaisPas: 'visageNeutre', aimePas: 'visageTriste' },
  peur: { aime: 'visageContent', neSaisPas: 'question', aimePas: 'visagePeur' },
} as const satisfies Record<string, SymbolesZones>

export type IdJeuSymboles = keyof typeof JEUX_SYMBOLES

export interface ModeleReponses {
  id: string
  textes: TextesZones
  symboles: IdJeuSymboles
}

export const MODELES_REPONSES: ModeleReponses[] = [
  { id: 'aime', symboles: 'coeurs', textes: { aime: 'J’aime', neSaisPas: 'Je ne sais pas', aimePas: 'J’aime pas' } },
  {
    id: 'droit',
    symboles: 'autorise',
    textes: { aime: 'J’ai le droit', neSaisPas: 'Je ne sais pas', aimePas: 'Je n’ai pas le droit' },
  },
  { id: 'peux', symboles: 'oui', textes: { aime: 'Je peux', neSaisPas: 'Je ne sais pas', aimePas: 'Je ne peux pas' } },
  {
    id: 'veux',
    symboles: 'pouces',
    textes: { aime: 'Je veux', neSaisPas: 'Je ne sais pas', aimePas: 'Je ne veux pas' },
  },
  { id: 'oui', symboles: 'oui', textes: { aime: 'Oui', neSaisPas: 'Je ne sais pas', aimePas: 'Non' } },
  {
    id: 'sais-faire',
    symboles: 'etoiles',
    textes: { aime: 'Je sais faire', neSaisPas: 'Un peu', aimePas: 'Je ne sais pas faire' },
  },
  {
    id: 'facile',
    symboles: 'visages',
    textes: { aime: 'C’est facile', neSaisPas: 'Un peu difficile', aimePas: 'C’est difficile' },
  },
  {
    id: 'bien',
    symboles: 'pouces',
    textes: { aime: 'C’est bien', neSaisPas: 'Je ne sais pas', aimePas: 'Ce n’est pas bien' },
  },
  {
    id: 'accord',
    symboles: 'pouces',
    textes: { aime: 'D’accord', neSaisPas: 'Je ne sais pas', aimePas: 'Pas d’accord' },
  },
  {
    id: 'content',
    symboles: 'visages',
    textes: { aime: 'Ça me rend content', neSaisPas: 'Ça ne me fait rien', aimePas: 'Ça me rend triste' },
  },
  {
    id: 'peur',
    symboles: 'peur',
    textes: { aime: 'Je suis rassuré', neSaisPas: 'Je ne sais pas', aimePas: 'Ça me fait peur' },
  },
]

/** Les textes et symboles utilisés quand un tapis n'en précise pas (anciens tapis). */
export const TEXTES_PAR_DEFAUT: TextesZones = MODELES_REPONSES[0].textes
export const SYMBOLES_PAR_DEFAUT: SymbolesZones = JEUX_SYMBOLES.pouces
