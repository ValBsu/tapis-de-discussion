import type { Tapis } from '../types'

interface Props {
  question: Tapis['question']
  /** Si fourni, toucher la question la lit à voix haute. */
  onLire?: () => void
}

/** L'encart du bas : la question posée au jeune, avec son picto (esprit TLA). */
export function EncartQuestion({ question, onLire }: Props) {
  const contenu = (
    <>
      {question.image && <img className="question__image" src={question.image.src} alt="" draggable={false} />}
      <p className="question__texte">{question.texte}</p>
    </>
  )
  if (!onLire) return <div className="question">{contenu}</div>
  return (
    <button type="button" className="question question--bouton" onClick={onLire} aria-label={`Écouter : ${question.texte}`}>
      {contenu}
      <IconeHautParleur className="question__ecouter" data-pdf-ignorer />
    </button>
  )
}

export function IconeHautParleur({ coupe = false, ...reste }: { coupe?: boolean; className?: string; 'data-pdf-ignorer'?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...reste}>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
      {coupe ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
      ) : (
        <path
          d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </svg>
  )
}
