import { useEffect, useRef, useState } from 'react'
import { EnteteApplication } from '../../../commun/composants/EnteteApplication'
import {
  BROUILLON_VIDE,
  brouillonDepuisTapis,
  ceQuiManque,
  construireTapis,
  derniereEtapeAccessible,
  estCommence,
  ETAPES,
  symbolesChoisis,
  textesChoisis,
  type Brouillon,
} from '../logique/creation'
import type { Tapis } from '../types'
import { ApercuTapis } from './creation/ApercuTapis'
import { EtapeImages, EtapeQuestion, EtapeReponses, EtapeVerifier } from './creation/Etapes'
import './creation.css'

interface Props {
  onRetour: () => void
  onLancer: (tapis: Tapis) => void
  /** Tapis à modifier : l'assistant s'ouvre rempli, directement sur la vérification. */
  tapisInitial?: Tapis
}

/** Le titre de chaque étape, posé comme une question à l'éducateur, et une phrase d'explication. */
const CONSIGNES = {
  question: {
    titre: 'Que voulez-vous demander au jeune ?',
    aide: 'La question s’affiche en bas du tapis. Une phrase courte et simple, comme vous la diriez à voix haute.',
  },
  reponses: {
    titre: 'Quelles réponses le jeune pourra-t-il donner ?',
    aide: 'Le tapis a trois zones : verte à gauche, grise au milieu, rouge à droite. Choisissez les mots qui vont avec votre question.',
  },
  images: {
    titre: 'Quelles images le jeune va-t-il ranger ?',
    aide: 'Tapez un mot puis touchez les images qui vous plaisent. Entre 4 et 10 images, c’est souvent idéal.',
  },
  verifier: {
    titre: 'Tout est prêt ? Vérifiez une dernière fois.',
    aide: 'Regardez l’aperçu : c’est ce que le jeune verra. Vous pouvez encore revenir aux étapes précédentes.',
  },
} as const

/** Préparation d'un tapis, étape par étape. */
export function Creation({ onRetour, onLancer, tapisInitial }: Props) {
  const [brouillon, setBrouillon] = useState<Brouillon>(() =>
    tapisInitial ? brouillonDepuisTapis(tapisInitial) : BROUILLON_VIDE,
  )
  const [indexEtape, setIndexEtape] = useState(tapisInitial ? ETAPES.length - 1 : 0)
  const titreRef = useRef<HTMLHeadingElement>(null)
  const pageRef = useRef<HTMLElement>(null)
  const premierAffichage = useRef(true)

  const etape = ETAPES[indexEtape]
  const consigne = CONSIGNES[etape.id]
  const manque = ceQuiManque(brouillon, etape.id)
  const accessible = derniereEtapeAccessible(brouillon)
  const derniere = indexEtape === ETAPES.length - 1

  // À chaque changement d'étape : on remonte en haut et on place le lecteur d'écran sur le titre.
  useEffect(() => {
    if (premierAffichage.current) {
      premierAffichage.current = false
      return
    }
    pageRef.current?.scrollTo({ top: 0 })
    titreRef.current?.focus({ preventScroll: true })
  }, [indexEtape])

  function quitter() {
    const message = tapisInitial
      ? 'Quitter sans relancer le tapis ? Les modifications seront perdues.'
      : 'Quitter la création ? Le tapis en cours sera perdu.'
    if (estCommence(brouillon) && !window.confirm(message)) return
    onRetour()
  }

  function suivant() {
    if (manque) return
    if (derniere) {
      const tapis = construireTapis(brouillon)
      if (tapis) onLancer(tapis)
      return
    }
    setIndexEtape(indexEtape + 1)
  }

  const propsEtape = { brouillon, modifier: setBrouillon }

  return (
    <main className="page creation" ref={pageRef}>
      <EnteteApplication onRetour={quitter} />

      <nav className="etapes" aria-label="Étapes de la création">
        <ol>
          {ETAPES.map((e, index) => {
            const faite = index < indexEtape || (index < accessible && index !== indexEtape)
            const etat = index === indexEtape ? 'courante' : faite ? 'faite' : 'a-venir'
            return (
              <li key={e.id} className={`etapes__etape etapes__etape--${etat}`}>
                <button
                  type="button"
                  onClick={() => setIndexEtape(index)}
                  disabled={index > accessible}
                  aria-current={index === indexEtape ? 'step' : undefined}
                >
                  <span className="etapes__rond" aria-hidden="true">
                    {etat === 'faite' ? '✓' : index + 1}
                  </span>
                  <span className="etapes__nom">
                    <span className="sr-only">Étape {index + 1} : </span>
                    {e.titre}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <div className="creation__corps">
        <section className="etape" aria-labelledby="titre-etape">
          <header className="etape__entete">
            <p className="etape__surtitre">
              Étape {indexEtape + 1} sur {ETAPES.length}
            </p>
            <h1 id="titre-etape" ref={titreRef} tabIndex={-1}>
              {consigne.titre}
            </h1>
            <p className="etape__aide">{consigne.aide}</p>
          </header>

          {etape.id === 'question' && <EtapeQuestion {...propsEtape} />}
          {etape.id === 'reponses' && <EtapeReponses {...propsEtape} />}
          {etape.id === 'images' && <EtapeImages {...propsEtape} />}
          {etape.id === 'verifier' && <EtapeVerifier {...propsEtape} />}
        </section>

        <aside className={`creation__apercu ${derniere ? 'creation__apercu--final' : ''}`} aria-label="Aperçu">
          <p className="creation__apercu-titre">Aperçu du tapis</p>
          <ApercuTapis
            question={brouillon.question}
            {...(brouillon.imageQuestion ? { imageQuestion: brouillon.imageQuestion } : {})}
            {...(brouillon.photoJeune ? { photoJeune: brouillon.photoJeune } : {})}
            textes={textesChoisis(brouillon)}
            symboles={symbolesChoisis(brouillon)}
            propositions={brouillon.propositions}
          />
        </aside>
      </div>

      <footer className="navigation">
        {indexEtape > 0 ? (
          <button type="button" className="navigation__precedent" onClick={() => setIndexEtape(indexEtape - 1)}>
            <span aria-hidden="true">←</span> Retour
          </button>
        ) : (
          <span />
        )}
        <p className="navigation__manque" role="status">
          {manque}
        </p>
        <button
          type="button"
          className={`navigation__suivant ${derniere ? 'navigation__suivant--lancer' : ''}`}
          onClick={suivant}
          disabled={Boolean(manque)}
        >
          {derniere ? 'Commencer avec le jeune' : 'Continuer'} <span aria-hidden="true">→</span>
        </button>
      </footer>
    </main>
  )
}
