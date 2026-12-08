import { describe, expect, it } from 'vitest'
import { JEUX_SYMBOLES } from '../choix-reponses'
import {
  BROUILLON_VIDE,
  brouillonDepuisTapis,
  ceQuiManque,
  construireTapis,
  deplacer,
  derniereEtapeAccessible,
  estCommence,
  type Brouillon,
} from './creation'

const image = { src: 'x.png', source: 'arasaac' as const }
const complet: Brouillon = {
  ...BROUILLON_VIDE,
  question: '  Qu’est-ce que tu aimes manger ?  ',
  idReponses: 'droit',
  propositions: [{ id: 'p1', libelle: ' Pâtes ', image }],
}

describe('ceQuiManque', () => {
  it('demande une question', () => {
    expect(ceQuiManque(BROUILLON_VIDE, 'question')).toBeTruthy()
    expect(ceQuiManque({ ...BROUILLON_VIDE, question: '   ' }, 'question')).toBeTruthy()
    expect(ceQuiManque(complet, 'question')).toBeUndefined()
  })

  it('accepte un modèle de réponses, mais exige les trois textes libres', () => {
    expect(ceQuiManque(BROUILLON_VIDE, 'reponses')).toBeUndefined()
    const libre = { ...BROUILLON_VIDE, idReponses: 'autre' }
    expect(ceQuiManque(libre, 'reponses')).toBeTruthy()
    const rempli = { ...libre, textesLibres: { aime: 'Oui', neSaisPas: 'Bof', aimePas: 'Non' } }
    expect(ceQuiManque(rempli, 'reponses')).toBeUndefined()
  })

  it('demande au moins une image, chacune avec un mot', () => {
    expect(ceQuiManque(BROUILLON_VIDE, 'images')).toBeTruthy()
    expect(ceQuiManque(complet, 'images')).toBeUndefined()
    const sansMot = { ...complet, propositions: [{ id: 'p1', libelle: ' ', image }] }
    expect(ceQuiManque(sansMot, 'images')).toBeTruthy()
  })
})

describe('derniereEtapeAccessible', () => {
  it('bloque à la première étape incomplète', () => {
    expect(derniereEtapeAccessible(BROUILLON_VIDE)).toBe(0)
    expect(derniereEtapeAccessible({ ...BROUILLON_VIDE, question: 'Q ?' })).toBe(2)
    expect(derniereEtapeAccessible(complet)).toBe(3)
  })
})

describe('construireTapis', () => {
  it('ne construit rien tant qu’il manque quelque chose', () => {
    expect(construireTapis(BROUILLON_VIDE)).toBeUndefined()
  })

  it('nettoie les textes et applique le modèle choisi', () => {
    const tapis = construireTapis(complet)
    expect(tapis?.question).toEqual({ texte: 'Qu’est-ce que tu aimes manger ?' })
    expect(tapis?.textesZones?.aime).toBe('J’ai le droit')
    expect(tapis?.symbolesZones).toEqual(JEUX_SYMBOLES.autorise)
    expect(tapis?.propositions[0].libelle).toBe('Pâtes')
    expect(tapis && 'photoJeune' in tapis).toBe(false)
  })

  it('garde la photo et le picto de la question', () => {
    const tapis = construireTapis({ ...complet, photoJeune: 'data:x', imageQuestion: image })
    expect(tapis?.photoJeune).toBe('data:x')
    expect(tapis?.question.image).toEqual(image)
  })
})

describe('estCommence', () => {
  it('repère un brouillon entamé', () => {
    expect(estCommence(BROUILLON_VIDE)).toBe(false)
    expect(estCommence(complet)).toBe(true)
  })
})

describe('deplacer', () => {
  it('échange deux voisins sans modifier l’original', () => {
    const liste = ['a', 'b', 'c']
    expect(deplacer(liste, 1, -1)).toEqual(['b', 'a', 'c'])
    expect(deplacer(liste, 1, 1)).toEqual(['a', 'c', 'b'])
    expect(liste).toEqual(['a', 'b', 'c'])
  })

  it('ne sort pas de la liste', () => {
    expect(deplacer(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
    expect(deplacer(['a', 'b'], 1, 1)).toEqual(['a', 'b'])
  })
})

describe('brouillonDepuisTapis', () => {
  it('retrouve le modèle de réponses et redonne le même tapis', () => {
    const tapis = construireTapis({ ...complet, photoJeune: 'data:x' })!
    const brouillon = brouillonDepuisTapis(tapis)
    expect(brouillon.idReponses).toBe('droit')
    expect(construireTapis(brouillon)).toEqual(tapis)
  })

  it('repasse en réponses libres quand le tapis n’utilise pas un modèle', () => {
    const libre = construireTapis({
      ...complet,
      idReponses: 'autre',
      symbolesLibres: 'etoiles',
      textesLibres: { aime: 'Oui', neSaisPas: 'Bof', aimePas: 'Non' },
    })!
    const brouillon = brouillonDepuisTapis(libre)
    expect(brouillon.idReponses).toBe('autre')
    expect(brouillon.symbolesLibres).toBe('etoiles')
    expect(brouillon.textesLibres).toEqual({ aime: 'Oui', neSaisPas: 'Bof', aimePas: 'Non' })
    expect(construireTapis(brouillon)).toEqual(libre)
  })

  it('accepte un ancien tapis sans textes ni symboles', () => {
    const brouillon = brouillonDepuisTapis({ question: { texte: 'Q ?' }, propositions: [] })
    expect(brouillon.idReponses).toBe('autre')
    expect(brouillon.textesLibres).toEqual({ aime: 'J’aime', neSaisPas: 'Je ne sais pas', aimePas: 'J’aime pas' })
    expect(brouillon.symbolesLibres).toBe('pouces')
  })
})
