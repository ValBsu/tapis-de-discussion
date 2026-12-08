import { capturerEcran } from './capture-ecran'
import { creerPdfImage } from './pdf-image'

/** Nom de fichier lisible : « tapis-sur-la-cour-est-ce-que-j-ai-le-droit-2026-12-08.pdf ». */
export function nomDeFichier(prefixe: string, titre: string, date = new Date()): string {
  const morceau = titre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
    .replace(/-+$/, '')
  const jour = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  return `${[prefixe, morceau, jour].filter(Boolean).join('-')}.pdf`
}

function versJpeg(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error('Impossible de créer l’image du tapis.'))
        blob.arrayBuffer().then((octets) => resolve(new Uint8Array(octets)), reject)
      },
      'image/jpeg',
      0.92,
    )
  })
}

/**
 * Télécharge un PDF A4 de ce qui est affiché dans l'élément, tel quel.
 * L'orientation suit l'écran : paysage si l'écran est plus large que haut, sinon portrait.
 */
export async function telechargerPdfEcran(element: HTMLElement, titre: string, nomFichier: string) {
  const canvas = await capturerEcran(element)
  const jpeg = await versJpeg(canvas)
  const pdf = creerPdfImage({ jpeg, largeur: canvas.width, hauteur: canvas.height, titre })
  const url = URL.createObjectURL(new Blob([pdf.slice().buffer], { type: 'application/pdf' }))
  const lien = document.createElement('a')
  lien.href = url
  lien.download = nomFichier
  document.body.append(lien)
  lien.click()
  lien.remove()
  // Laisse le temps au navigateur (Safari surtout) de récupérer le fichier.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
