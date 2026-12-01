// Les règles du tapis, sans aucun affichage (fonctions pures).
// Une fonction pure reçoit des données et en renvoie de nouvelles,
// sans rien modifier autour d'elle : on peut donc la tester facilement.

import type { Barres, Placements, Proposition, Tapis, Zone } from '../types'

/** Pose (ou repose) une proposition dans une zone. Renvoie de NOUVEAUX placements. */
export function placer(placements: Placements, idProposition: string, zone: Zone): Placements {
  if (placements[idProposition] === zone) return placements // rien ne change
  return { ...placements, [idProposition]: zone }
}

/** La prochaine proposition à montrer au jeune, ou `undefined` s'il n'en reste plus. */
export function propositionEnCours(tapis: Tapis, placements: Placements): Proposition | undefined {
  return tapis.propositions.find((proposition) => placements[proposition.id] === undefined)
}

/** Les propositions déjà posées dans une zone, dans l'ordre du tapis. */
export function propositionsDansZone(tapis: Tapis, placements: Placements, zone: Zone): Proposition[] {
  return tapis.propositions.filter((proposition) => placements[proposition.id] === zone)
}

/** Vrai quand toutes les propositions ont été rangées. */
export function estTermine(tapis: Tapis, placements: Placements): boolean {
  return propositionEnCours(tapis, placements) === undefined
}

/** Vérifie qu'une valeur reçue du glisser-déposer est bien une zone (sécurité). */
export function estUneZone(valeur: unknown): valeur is Zone {
  return valeur === 'aime' || valeur === 'neSaisPas' || valeur === 'aimePas'
}

/** Niveau de « tassement » d'une zone : plus il y a de pictos, plus ils sont petits (0 = taille normale). */
export type Densite = 0 | 1 | 2 | 3 | 4

/**
 * La zone du milieu est plus petite (moitié de colonne étroite) : elle se tasse trois fois plus vite.
 * Seuils choisis pour un iPad : au-delà du niveau 3, la zone défile.
 * Le niveau 4 ne sert qu'au PDF (sur l'écran, il ressemble au niveau 3).
 */
export function densiteZone(nombreDePictos: number, zone: Zone): Densite {
  const charge = zone === 'neSaisPas' ? nombreDePictos * 3 : nombreDePictos
  if (charge <= 4) return 0
  if (charge <= 8) return 1
  if (charge <= 15) return 2
  if (charge <= 30) return 3
  return 4
}

// ---------- Étape finale : barrer les pictos de la zone rouge ----------

/** Barre un picto (croix rouge). Renvoie de NOUVELLES barres. */
export function barrer(barres: Barres, idProposition: string): Barres {
  if (barres[idProposition]) return barres
  return { ...barres, [idProposition]: true }
}

/** Enlève la croix d'un picto (quand il quitte la zone rouge). */
export function retirerBarre(barres: Barres, idProposition: string): Barres {
  if (!barres[idProposition]) return barres
  const { [idProposition]: _retire, ...reste } = barres
  return reste
}

/** Pictos de la zone rouge pas encore barrés. L'étape de la croix dure tant qu'il en reste. */
export function pictosABarrer(tapis: Tapis, placements: Placements, barres: Barres): Proposition[] {
  return propositionsDansZone(tapis, placements, 'aimePas').filter((proposition) => !barres[proposition.id])
}
