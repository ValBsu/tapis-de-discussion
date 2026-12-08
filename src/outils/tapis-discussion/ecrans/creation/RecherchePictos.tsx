import { useState, type FormEvent } from 'react'
import { imageArasaac, rechercherPictogrammes, type PictoArasaac } from '../../../../commun/pictos/arasaac'
import type { Image } from '../../../../commun/pictos/types'

interface Props {
  /** Texte d'exemple dans le champ. */
  exemple: string
  etiquette: string
  /** Toucher un picto : l'ajouter, ou le retirer s'il est déjà choisi. */
  onToucher: (picto: PictoArasaac, image: Image) => void
  estChoisi: (image: Image) => boolean
  /** Si fourni : propose d'ajouter le mot cherché sans image. */
  onTexteSeul?: (mot: string) => void
}

/** Un champ de recherche ARASAAC et une grille de pictos à toucher. */
export function RecherchePictos({ exemple, etiquette, onToucher, estChoisi, onTexteSeul }: Props) {
  const [terme, setTerme] = useState('')
  const [termeCherche, setTermeCherche] = useState('')
  const [resultats, setResultats] = useState<PictoArasaac[]>([])
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState('')

  async function chercher(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const mot = terme.trim()
    if (!mot) return

    setEnCours(true)
    setErreur('')
    setResultats([])
    setTermeCherche('')
    try {
      setResultats(await rechercherPictogrammes(mot))
      setTermeCherche(mot)
    } catch (e: unknown) {
      setErreur(e instanceof Error ? e.message : 'La recherche est indisponible. Vérifiez votre connexion.')
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="recherche">
      <form className="recherche__barre" onSubmit={chercher} role="search">
        <label className="recherche__champ">
          <span className="sr-only">{etiquette}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="recherche__loupe">
            <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <path d="M15.5 15.5L21 21" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={terme}
            onChange={(e) => setTerme(e.target.value)}
            placeholder={exemple}
            maxLength={80}
            enterKeyHint="search"
            autoComplete="off"
          />
        </label>
        <button className="recherche__bouton" type="submit" disabled={!terme.trim() || enCours}>
          {enCours ? 'Recherche…' : 'Chercher'}
        </button>
      </form>

      {erreur && (
        <p className="message message--erreur" role="alert">
          {erreur}
        </p>
      )}

      {termeCherche && (
        <p className="recherche__bilan" role="status">
          {resultats.length === 0
            ? `Aucune image trouvée pour « ${termeCherche} ». Essayez un mot plus simple.`
            : 'Touchez une image pour la choisir. Touchez-la encore pour l’enlever.'}
        </p>
      )}

      {resultats.length > 0 && (
        <ul className="recherche__grille">
          {resultats.slice(0, 30).map((picto, index) => {
            const image = imageArasaac(picto.id)
            const choisi = estChoisi(image)
            return (
              <li key={`${picto.id}-${index}`}>
                <button
                  type="button"
                  className={`tuile ${choisi ? 'tuile--choisie' : ''}`}
                  aria-pressed={choisi}
                  onClick={() => onToucher(picto, image)}
                >
                  <img src={image.src} alt="" loading="lazy" />
                  <span>{picto.libelle}</span>
                  <span className="tuile__coche" aria-hidden="true">
                    ✓
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {onTexteSeul && termeCherche && (
        <button type="button" className="bouton-lien" onClick={() => onTexteSeul(termeCherche)}>
          + Ajouter « {termeCherche} » sans image (texte seul)
        </button>
      )}
    </div>
  )
}
