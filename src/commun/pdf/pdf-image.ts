// Un PDF d'une page contenant une seule image JPEG, écrit à la main (aucune bibliothèque).
// Le format PDF accepte le JPEG tel quel (filtre DCTDecode) : il suffit de l'emballer.

/** Format A4 en points PDF (1 point = 1/72 de pouce). */
const A4_PETIT_COTE = 595.28
const A4_GRAND_COTE = 841.89

export interface OptionsPdf {
  /** Les octets du fichier JPEG. */
  jpeg: Uint8Array
  /** Taille de l'image en pixels. */
  largeur: number
  hauteur: number
  /** Marge autour de l'image, en points. */
  marge?: number
  titre?: string
}

/** Paysage si l'image est plus large que haute, sinon portrait : la page suit le rendu. */
export function orientationPour(largeur: number, hauteur: number): 'paysage' | 'portrait' {
  return largeur >= hauteur ? 'paysage' : 'portrait'
}

/** Place l'image au centre de la page, la plus grande possible sans la déformer. */
export function placerDansLaPage(largeur: number, hauteur: number, marge: number) {
  const paysage = orientationPour(largeur, hauteur) === 'paysage'
  const page = paysage
    ? { largeur: A4_GRAND_COTE, hauteur: A4_PETIT_COTE }
    : { largeur: A4_PETIT_COTE, hauteur: A4_GRAND_COTE }
  const echelle = Math.min((page.largeur - 2 * marge) / largeur, (page.hauteur - 2 * marge) / hauteur)
  const l = largeur * echelle
  const h = hauteur * echelle
  return { page, image: { x: (page.largeur - l) / 2, y: (page.hauteur - h) / 2, largeur: l, hauteur: h } }
}

/** Texte PDF entre parenthèses : on n'y garde que l'ASCII imprimable (accents retirés). */
function textePdf(texte: string): string {
  const ascii = texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[^\x20-\x7e]/g, '')
  return `(${ascii.replace(/[\\()]/g, (c) => `\\${c}`)})`
}

const nombre = (n: number) => (Math.round(n * 100) / 100).toString()

export function creerPdfImage({ jpeg, largeur, hauteur, marge = 18, titre }: OptionsPdf): Uint8Array {
  const { page, image } = placerDansLaPage(largeur, hauteur, marge)
  const encodeur = new TextEncoder()
  const morceaux: Uint8Array[] = []
  const positions: number[] = []
  let taille = 0

  const ecrire = (partie: string | Uint8Array) => {
    const octets = typeof partie === 'string' ? encodeur.encode(partie) : partie
    morceaux.push(octets)
    taille += octets.length
  }
  const objet = (numero: number, ...contenu: (string | Uint8Array)[]) => {
    positions[numero] = taille
    ecrire(`${numero} 0 obj\n`)
    contenu.forEach(ecrire)
    ecrire('\nendobj\n')
  }

  const dessin = `q ${nombre(image.largeur)} 0 0 ${nombre(image.hauteur)} ${nombre(image.x)} ${nombre(image.y)} cm /Im0 Do Q`

  ecrire('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')
  objet(1, '<< /Type /Catalog /Pages 2 0 R >>')
  objet(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  objet(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${nombre(page.largeur)} ${nombre(page.hauteur)}] ` +
      '/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>',
  )
  objet(
    4,
    `<< /Type /XObject /Subtype /Image /Width ${largeur} /Height ${hauteur} /ColorSpace /DeviceRGB ` +
      `/BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    jpeg,
    '\nendstream',
  )
  objet(5, `<< /Length ${dessin.length} >>\nstream\n${dessin}\nendstream`)
  objet(6, `<< /Title ${textePdf(titre ?? 'Tapis de discussion')} /Producer (Tapis de discussion) >>`)

  const debutXref = taille
  ecrire(`xref\n0 7\n0000000000 65535 f \n`)
  for (let numero = 1; numero <= 6; numero++) ecrire(`${String(positions[numero]).padStart(10, '0')} 00000 n \n`)
  ecrire(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${debutXref}\n%%EOF\n`)

  const pdf = new Uint8Array(taille)
  let decalage = 0
  for (const morceau of morceaux) {
    pdf.set(morceau, decalage)
    decalage += morceau.length
  }
  return pdf
}
