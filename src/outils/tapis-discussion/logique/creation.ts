// La logique de l'assistant de création, sans affichage (testable sans navigateur).

import type { Image } from '../../../commun/pictos/types'
import { JEUX_SYMBOLES, MODELES_REPONSES, TEXTES_PAR_DEFAUT, type IdJeuSymboles } from '../choix-reponses'
import type { Proposition, SymbolesZones, Tapis, TextesZones } from '../types'

/** Les étapes de l'assistant, dans l'ordre. */
export const ETAPES = [
  { id: 'question', titre: 'La question' },
  { id: 'reponses', titre: 'Les réponses' },
  { id: 'images', titre: 'Les images' },
  { id: 'verifier', titre: 'Vérifier' },
] as const

export type IdEtape = (typeof ETAPES)[number]['id']

/** Tout ce que l'éducateur a rempli jusqu'ici. */
export interface Brouillon {
  question: string
  imageQuestion?: Image
  photoJeune?: string
  /** Identifiant d'un modèle de réponses, ou « autre » pour des textes libres. */
  idReponses: string
  symbolesLibres: IdJeuSymboles
  textesLibres: TextesZones
  propositions: Proposition[]
}

export const BROUILLON_VIDE: Brouillon = {
  question: '',
  idReponses: MODELES_REPONSES[0].id,
  symbolesLibres: 'pouces',
  textesLibres: { aime: '', neSaisPas: 'Je ne sais pas', aimePas: '' },
  propositions: [],
}

/** Des questions toutes prêtes, chacune avec les réponses qui lui vont. */
export const EXEMPLES_QUESTIONS = [
  { question: 'Qu’est-ce que tu aimes manger ?', idReponses: 'aime' },
  { question: 'Sur la cour, est-ce que j’ai le droit ?', idReponses: 'droit' },
  { question: 'Qu’est-ce que tu sais faire tout seul ?', idReponses: 'sais-faire' },
  { question: 'Qu’est-ce que tu veux faire cet après-midi ?', idReponses: 'veux' },
  { question: 'Qu’est-ce qui te fait peur ?', idReponses: 'peur' },
] as const

export function textesChoisis(brouillon: Brouillon): TextesZones {
  if (brouillon.idReponses === 'autre') {
    return {
      aime: brouillon.textesLibres.aime.trim(),
      neSaisPas: brouillon.textesLibres.neSaisPas.trim(),
      aimePas: brouillon.textesLibres.aimePas.trim(),
    }
  }
  return MODELES_REPONSES.find((modele) => modele.id === brouillon.idReponses)?.textes ?? TEXTES_PAR_DEFAUT
}

export function symbolesChoisis(brouillon: Brouillon): SymbolesZones {
  if (brouillon.idReponses === 'autre') return JEUX_SYMBOLES[brouillon.symbolesLibres]
  const modele = MODELES_REPONSES.find((m) => m.id === brouillon.idReponses)
  return JEUX_SYMBOLES[modele?.symboles ?? 'pouces']
}

/**
 * Ce qui manque pour quitter une étape, en mots simples.
 * Renvoie undefined quand l'étape est complète.
 */
export function ceQuiManque(brouillon: Brouillon, etape: IdEtape): string | undefined {
  switch (etape) {
    case 'question':
      return brouillon.question.trim() ? undefined : 'Écrivez la question (ou touchez un exemple).'
    case 'reponses': {
      const textes = textesChoisis(brouillon)
      return textes.aime && textes.neSaisPas && textes.aimePas ? undefined : 'Écrivez le texte des trois zones.'
    }
    case 'images':
      if (brouillon.propositions.length === 0) return 'Ajoutez au moins une image.'
      return brouillon.propositions.some((p) => !p.libelle.trim()) ? 'Chaque image doit avoir un mot.' : undefined
    case 'verifier':
      for (const autre of ETAPES) {
        if (autre.id === 'verifier') break
        const manque = ceQuiManque(brouillon, autre.id)
        if (manque) return manque
      }
      return undefined
  }
}

/** Jusqu'où peut-on aller ? Toutes les étapes avant celle-ci doivent être complètes. */
export function derniereEtapeAccessible(brouillon: Brouillon): number {
  let index = 0
  while (index < ETAPES.length - 1 && !ceQuiManque(brouillon, ETAPES[index].id)) index++
  return index
}

/** Le brouillon contient-il quelque chose qu'on perdrait en quittant ? */
export function estCommence(brouillon: Brouillon): boolean {
  return Boolean(brouillon.question.trim() || brouillon.propositions.length > 0 || brouillon.photoJeune)
}

/** Le tapis prêt à être utilisé avec le jeune (undefined s'il manque quelque chose). */
export function construireTapis(brouillon: Brouillon): Tapis | undefined {
  if (ceQuiManque(brouillon, 'verifier')) return undefined
  return {
    question: {
      texte: brouillon.question.trim(),
      ...(brouillon.imageQuestion ? { image: brouillon.imageQuestion } : {}),
    },
    textesZones: textesChoisis(brouillon),
    symbolesZones: symbolesChoisis(brouillon),
    ...(brouillon.photoJeune ? { photoJeune: brouillon.photoJeune } : {}),
    propositions: brouillon.propositions.map((p) => ({ ...p, libelle: p.libelle.trim() })),
  }
}

/** Déplace un élément d'une case vers le début (-1) ou la fin (+1) de la liste. */
export function deplacer<T>(liste: readonly T[], index: number, sens: -1 | 1): T[] {
  const cible = index + sens
  if (index < 0 || index >= liste.length || cible < 0 || cible >= liste.length) return [...liste]
  const copie = [...liste]
  ;[copie[index], copie[cible]] = [copie[cible], copie[index]]
  return copie
}

const memesValeurs = (a: Readonly<Record<string, string>>, b: Readonly<Record<string, string>>) =>
  a.aime === b.aime && a.neSaisPas === b.neSaisPas && a.aimePas === b.aimePas

/** Retrouve le brouillon d'un tapis déjà créé, pour le modifier. */
export function brouillonDepuisTapis(tapis: Tapis): Brouillon {
  const textes = tapis.textesZones ?? TEXTES_PAR_DEFAUT
  const symboles = tapis.symbolesZones ?? JEUX_SYMBOLES.pouces
  const modele = MODELES_REPONSES.find(
    (m) => memesValeurs(m.textes, textes) && memesValeurs(JEUX_SYMBOLES[m.symboles], symboles),
  )
  const idSymboles = (Object.keys(JEUX_SYMBOLES) as IdJeuSymboles[]).find((id) =>
    memesValeurs(JEUX_SYMBOLES[id], symboles),
  )
  return {
    question: tapis.question.texte,
    ...(tapis.question.image ? { imageQuestion: tapis.question.image } : {}),
    ...(tapis.photoJeune ? { photoJeune: tapis.photoJeune } : {}),
    idReponses: modele?.id ?? 'autre',
    symbolesLibres: idSymboles ?? 'pouces',
    textesLibres: modele ? BROUILLON_VIDE.textesLibres : textes,
    propositions: tapis.propositions.map((p) => ({ ...p })),
  }
}
