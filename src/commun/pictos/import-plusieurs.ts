// Import de plusieurs images d'un coup : sélection multiple, dossier entier ou fichier ZIP.
// Tout reste sur l'appareil : rien n'est envoyé à un serveur.

import { unzip } from 'fflate'
import { lireImageLocale } from './image-locale'

const EXTENSIONS_IMAGES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
}

/** Nombre maximum d'images importées en une fois (évite de bloquer la tablette). */
const MAX_IMAGES = 100

export interface ImageImportee {
  libelle: string
  src: string
}

export interface ResultatImport {
  images: ImageImportee[]
  /** Fichiers non importés, avec la raison (affichés au professionnel). */
  ignores: string[]
}

function extension(nom: string): string {
  return nom.split('.').pop()?.toLowerCase() ?? ''
}

function estZip(fichier: File): boolean {
  return (
    extension(fichier.name) === 'zip' ||
    fichier.type === 'application/zip' ||
    fichier.type === 'application/x-zip-compressed'
  )
}

/** « dossier/03-jouer_au_foot.png » → « jouer au foot » (le numéro sert seulement à l'ordre). */
function libelleDepuisNom(chemin: string): string {
  const nom = chemin.split('/').pop() ?? chemin
  return (
    nom
      .replace(/\.[^.]+$/, '')
      .replace(/^\d+\s*[-_. ]\s*/, '')
      .replace(/[_-]+/g, ' ')
      .trim() || 'Image'
  )
}

/** Fichiers cachés ajoutés par macOS/Windows dans les dossiers et ZIP : on les saute sans prévenir. */
function estFichierSysteme(chemin: string): boolean {
  return chemin
    .split('/')
    .some((morceau) => morceau.startsWith('.') || morceau === '__MACOSX' || morceau === 'Thumbs.db')
}

function dezipper(fichier: File): Promise<File[]> {
  return fichier.arrayBuffer().then(
    (contenu) =>
      new Promise((resolve, reject) => {
        unzip(new Uint8Array(contenu), (erreur, entrees) => {
          if (erreur) {
            reject(new Error(`Impossible d’ouvrir le fichier ZIP « ${fichier.name} ».`))
            return
          }
          const fichiers = Object.entries(entrees)
            .filter(([chemin]) => !chemin.endsWith('/') && !estFichierSysteme(chemin))
            .map(([chemin, octets]) => {
              const type = EXTENSIONS_IMAGES[extension(chemin)] ?? ''
              return new File([octets as Uint8Array<ArrayBuffer>], chemin, { type })
            })
          resolve(fichiers)
        })
      }),
  )
}

/** Lit une liste de fichiers (images, dossier ou ZIP) et renvoie les images trouvées, triées par nom. */
export async function importerPlusieursImages(fichiersChoisis: File[]): Promise<ResultatImport> {
  const ignores: string[] = []
  const candidats: { chemin: string; fichier: File }[] = []

  for (const fichier of fichiersChoisis) {
    // Dans un dossier, le navigateur donne le chemin complet (ex. « pictos/foot.png »).
    const chemin = fichier.webkitRelativePath || fichier.name
    if (estFichierSysteme(chemin)) continue
    if (estZip(fichier)) {
      try {
        for (const contenu of await dezipper(fichier)) candidats.push({ chemin: contenu.name, fichier: contenu })
      } catch (erreur: unknown) {
        ignores.push(erreur instanceof Error ? erreur.message : `${fichier.name} : ZIP illisible`)
      }
    } else {
      candidats.push({ chemin, fichier })
    }
  }

  // Ordre naturel : « 2.png » avant « 10.png ».
  candidats.sort((a, b) => a.chemin.localeCompare(b.chemin, 'fr', { numeric: true }))

  const images: ImageImportee[] = []
  for (const { chemin, fichier } of candidats) {
    const nom = chemin.split('/').pop() ?? chemin
    if (!fichier.type.startsWith('image/')) {
      ignores.push(`${nom} : ce n’est pas une image`)
      continue
    }
    if (images.length >= MAX_IMAGES) {
      ignores.push(`${nom} : limite de ${MAX_IMAGES} images atteinte`)
      continue
    }
    try {
      images.push({ libelle: libelleDepuisNom(chemin), src: await lireImageLocale(fichier) })
    } catch (erreur: unknown) {
      ignores.push(`${nom} : ${erreur instanceof Error ? erreur.message : 'illisible'}`)
    }
  }

  return { images, ignores }
}
