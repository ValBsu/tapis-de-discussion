// La "forme" des données du tapis (types TypeScript).
// Aucune logique ici : seulement la description de ce qu'est un tapis.

import type { Image } from '../../commun/pictos/types'

/** Les trois zones du tapis : j'aime | je ne sais pas (au milieu) | j'aime pas. */
export type Zone = 'aime' | 'neSaisPas' | 'aimePas'

/** Le texte affiché dans chaque zone (ex. « J’ai le droit » / « Je ne sais pas » / « Je n’ai pas le droit »). */
export type TextesZones = Readonly<Record<Zone, string>>

/** Les symboles possibles en haut d'une zone (voir composants/Symbole.tsx). */
export type NomSymbole =
  | 'pouceHaut'
  | 'pouceBas'
  | 'coeur'
  | 'coeurBarre'
  | 'coche'
  | 'croix'
  | 'interdit'
  | 'etoile'
  | 'demiEtoile'
  | 'etoileVide'
  | 'visageContent'
  | 'visageNeutre'
  | 'visageTriste'
  | 'visagePeur'
  | 'question'

/** Le symbole de chaque zone (ex. cœur / point d'interrogation / cœur barré). */
export type SymbolesZones = Readonly<Record<Zone, NomSymbole>>

/** Une proposition que le jeune va ranger (ex. « jouer au foot »). */
export interface Proposition {
  id: string
  libelle: string
  image?: Image
}

/** Tout ce que le professionnel prépare avant la séance. */
export interface Tapis {
  question: {
    texte: string
    image?: Image
  }
  /** Texte des zones. Absent = « J’aime » / « Je ne sais pas » / « J’aime pas ». */
  textesZones?: TextesZones
  /** Symboles des zones. Absent = pouce levé / point d'interrogation / pouce baissé. */
  symbolesZones?: SymbolesZones
  /** Photo du jeune (facultative dans la maquette). */
  photoJeune?: string
  /** Dans l'ordre où elles seront proposées. */
  propositions: Proposition[]
}

/** Pictos de la zone rouge que le jeune a barrés avec la croix : identifiant → true. */
export type Barres = Readonly<Record<string, true>>

/** Où chaque proposition a été posée : identifiant → zone. Absent = pas encore posée. */
export type Placements = Readonly<Record<string, Zone>>

/** Où en est une séance : ce qu'il faut pour la reprendre si elle a été effacée par erreur. */
export interface EtatSeance {
  placements: Placements
  barres: Barres
}
