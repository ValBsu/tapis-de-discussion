import { describe, expect, it } from 'vitest'
import type { Tapis } from '../types'
import {
  barrer,
  densiteZone,
  estTermine,
  pictosABarrer,
  retirerBarre,
  estUneZone,
  placer,
  propositionEnCours,
  propositionsDansZone,
} from './tapis'

const image = { src: 'x.png', source: 'arasaac' as const }
const tapis: Tapis = {
  question: { texte: 'Sur la cour, est-ce que j’ai le droit ?' },
  propositions: [
    { id: 'foot', libelle: 'Jouer au foot', image },
    { id: 'courir', libelle: 'Courir', image },
    { id: 'taper', libelle: 'Taper les autres', image },
  ],
}

describe('propositionEnCours', () => {
  it('propose d’abord la première proposition', () => {
    expect(propositionEnCours(tapis, {})?.id).toBe('foot')
  })

  it('passe à la suivante quand la première est posée', () => {
    expect(propositionEnCours(tapis, { foot: 'aime' })?.id).toBe('courir')
  })

  it('ne propose plus rien quand tout est posé', () => {
    expect(propositionEnCours(tapis, { foot: 'aime', courir: 'aime', taper: 'aimePas' })).toBeUndefined()
  })
})

describe('placer', () => {
  it('pose une proposition sans modifier les anciens placements', () => {
    const avant = {}
    const apres = placer(avant, 'foot', 'aime')
    expect(apres).toEqual({ foot: 'aime' })
    expect(avant).toEqual({}) // l'ancien objet n'a pas bougé
  })

  it('permet de changer d’avis (reprise d’un picto)', () => {
    expect(placer({ foot: 'aime' }, 'foot', 'aimePas')).toEqual({ foot: 'aimePas' })
  })
})

describe('propositionsDansZone et estTermine', () => {
  it('range chaque proposition dans la bonne zone', () => {
    const placements = { foot: 'aime', courir: 'neSaisPas', taper: 'aimePas' } as const
    expect(propositionsDansZone(tapis, placements, 'aime').map((p) => p.id)).toEqual(['foot'])
    expect(propositionsDansZone(tapis, placements, 'neSaisPas').map((p) => p.id)).toEqual(['courir'])
    expect(propositionsDansZone(tapis, placements, 'aimePas').map((p) => p.id)).toEqual(['taper'])
    expect(estTermine(tapis, placements)).toBe(true)
    expect(estTermine(tapis, { foot: 'aime' })).toBe(false)
  })

  it('considère un tapis vide comme terminé (pas de blocage)', () => {
    expect(estTermine({ ...tapis, propositions: [] }, {})).toBe(true)
  })
})

describe('estUneZone', () => {
  it('refuse tout ce qui n’est pas une zone', () => {
    expect(estUneZone('aime')).toBe(true)
    expect(estUneZone('neSaisPas')).toBe(true)
    expect(estUneZone('milieu')).toBe(false)
    expect(estUneZone(undefined)).toBe(false)
  })
})

describe('densiteZone', () => {
  it('réduit les pictos par paliers quand la zone se remplit', () => {
    expect(densiteZone(0, 'aime')).toBe(0)
    expect(densiteZone(4, 'aime')).toBe(0)
    expect(densiteZone(5, 'aime')).toBe(1)
    expect(densiteZone(9, 'aimePas')).toBe(2)
    expect(densiteZone(30, 'aime')).toBe(3)
    expect(densiteZone(40, 'aime')).toBe(4)
  })

  it('tasse plus vite la zone du milieu, plus petite', () => {
    expect(densiteZone(1, 'neSaisPas')).toBe(0)
    expect(densiteZone(2, 'neSaisPas')).toBe(1)
    expect(densiteZone(3, 'neSaisPas')).toBe(2)
    expect(densiteZone(6, 'neSaisPas')).toBe(3)
    expect(densiteZone(11, 'neSaisPas')).toBe(4)
  })
})

describe('barrer les pictos de la zone rouge', () => {
  const placements = { foot: 'aime', courir: 'aimePas', taper: 'aimePas' } as const

  it('liste les pictos rouges encore à barrer', () => {
    expect(pictosABarrer(tapis, placements, {}).map((p) => p.id)).toEqual(['courir', 'taper'])
    expect(pictosABarrer(tapis, placements, { taper: true }).map((p) => p.id)).toEqual(['courir'])
    expect(pictosABarrer(tapis, placements, { courir: true, taper: true })).toEqual([])
  })

  it('barre sans modifier les anciennes barres, et peut retirer une croix', () => {
    const avant = {}
    const apres = barrer(avant, 'taper')
    expect(apres).toEqual({ taper: true })
    expect(avant).toEqual({})
    expect(retirerBarre(apres, 'taper')).toEqual({})
  })
})
