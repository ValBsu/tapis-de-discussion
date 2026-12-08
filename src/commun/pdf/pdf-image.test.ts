import { describe, expect, it } from 'vitest'
import { creerPdfImage, orientationPour, placerDansLaPage } from './pdf-image'

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9])
const lire = (octets: Uint8Array) => new TextDecoder('latin1').decode(octets)

describe('orientationPour', () => {
  it('suit la forme du rendu', () => {
    expect(orientationPour(1180, 820)).toBe('paysage')
    expect(orientationPour(820, 1180)).toBe('portrait')
  })
})

describe('placerDansLaPage', () => {
  it('centre l’image sans la déformer et sans dépasser les marges', () => {
    const { page, image } = placerDansLaPage(1180, 820, 18)
    expect(page.largeur).toBeGreaterThan(page.hauteur)
    expect(image.largeur / image.hauteur).toBeCloseTo(1180 / 820)
    expect(image.x).toBeGreaterThanOrEqual(18 - 1e-9)
    expect(image.y).toBeGreaterThanOrEqual(18 - 1e-9)
    expect(image.x + image.largeur).toBeLessThanOrEqual(page.largeur - 18 + 1e-9)
    expect(image.y + image.hauteur).toBeLessThanOrEqual(page.hauteur - 18 + 1e-9)
  })

  it('passe en portrait pour un écran tenu à la verticale', () => {
    const { page } = placerDansLaPage(820, 1180, 18)
    expect(page.hauteur).toBeGreaterThan(page.largeur)
  })
})

describe('creerPdfImage', () => {
  const pdf = creerPdfImage({ jpeg, largeur: 1180, hauteur: 820, titre: 'Qu’est-ce que tu aimes (manger) ?' })
  const texte = lire(pdf)

  it('produit un PDF complet', () => {
    expect(texte.startsWith('%PDF-1.4')).toBe(true)
    expect(texte.trimEnd().endsWith('%%EOF')).toBe(true)
    expect(texte).toContain('/Filter /DCTDecode')
    expect(texte).toContain(`/Length ${jpeg.length}`)
  })

  it('a une table des positions exacte', () => {
    const debut = Number(/startxref\n(\d+)/.exec(texte)?.[1])
    expect(texte.slice(debut, debut + 4)).toBe('xref')
    const positions = [...texte.slice(debut).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]))
    expect(positions).toHaveLength(6)
    positions.forEach((position, index) => {
      expect(texte.slice(position, position + 8)).toBe(`${index + 1} 0 obj\n`)
    })
  })

  it('échappe le titre', () => {
    expect(texte).toContain("/Title (Qu'est-ce que tu aimes \\(manger\\) ?)")
  })
})
