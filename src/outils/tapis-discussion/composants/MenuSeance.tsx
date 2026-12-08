import { useEffect, useRef } from 'react'

interface Props {
  ouvert: boolean
  /** Le jeune a tout rangé et barré : la séance est finie. */
  fini: boolean
  pdfEnCours: boolean
  onFermer: () => void
  onTelechargerPdf: () => void
  onRejouer: () => void
  onModifier: () => void
  onAccueil: () => void
}

/**
 * Le menu de l'éducateur, derrière le bouton « Terminer ».
 * Il sert aussi de confirmation : un appui par erreur du jeune ne fait rien perdre.
 */
export function MenuSeance({
  ouvert,
  fini,
  pdfEnCours,
  onFermer,
  onTelechargerPdf,
  onRejouer,
  onModifier,
  onAccueil,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialogue = ref.current
    if (!dialogue) return
    if (ouvert && !dialogue.open) dialogue.showModal()
    if (!ouvert && dialogue.open) dialogue.close()
  }, [ouvert])

  return (
    <dialog
      ref={ref}
      className="menu-seance"
      aria-labelledby="titre-menu-seance"
      data-pdf-ignorer
      onClose={onFermer}
      // Toucher le fond grisé referme le menu.
      onClick={(e) => {
        if (e.target === e.currentTarget) onFermer()
      }}
    >
      <div className="menu-seance__contenu">
        <h2 id="titre-menu-seance">{fini ? 'La séance est terminée' : 'Mettre fin à la séance ?'}</h2>
        <p className="menu-seance__texte">
          {fini
            ? 'Pensez à télécharger le PDF : les réponses du jeune ne sont pas gardées ensuite.'
            : 'Les réponses du jeune ne seront pas gardées.'}
        </p>

        <div className="menu-seance__actions">
          {fini ? (
            <button
              type="button"
              className="menu-seance__principal"
              onClick={onTelechargerPdf}
              disabled={pdfEnCours}
              autoFocus
            >
              {pdfEnCours ? 'Création du PDF…' : 'Télécharger le PDF'}
            </button>
          ) : (
            <button type="button" className="menu-seance__principal" onClick={onFermer} autoFocus>
              Continuer la séance
            </button>
          )}

          <button type="button" className="menu-seance__option" onClick={onRejouer}>
            <strong>Rejouer ce tapis</strong>
            <span>Recommencer à zéro, par exemple avec un autre jeune</span>
          </button>
          <button type="button" className="menu-seance__option" onClick={onModifier}>
            <strong>Modifier ce tapis</strong>
            <span>Changer la question, les réponses ou les images</span>
          </button>
          <button type="button" className="menu-seance__option menu-seance__option--quitter" onClick={onAccueil}>
            <strong>Retour à l’accueil</strong>
            <span>Créer un autre tapis</span>
          </button>
        </div>

        {fini && (
          <button type="button" className="menu-seance__fermer" onClick={onFermer}>
            Revenir au tapis
          </button>
        )}
      </div>
    </dialog>
  )
}
