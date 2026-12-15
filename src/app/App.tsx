import { useState } from 'react'
import { compter } from '../commun/statistiques'
import { preparerVoix } from '../commun/voix'
import { Creation, Utilisation } from '../outils/tapis-discussion'
import type { EtatSeance, Tapis } from '../outils/tapis-discussion'
import { Accueil } from './Accueil'
import { FiletDeSecurite } from './FiletDeSecurite'
import './app.css'

// Quel écran est affiché. Pas besoin d'une bibliothèque de navigation pour quelques écrans.
type Ecran = 'accueil' | 'creation' | 'utilisation'

export function App() {
  const [ecran, setEcran] = useState<Ecran>('accueil')
  /** Le tapis en cours (démo ou créé) : il sert pour « Rejouer » et « Modifier ». */
  const [tapis, setTapis] = useState<Tapis | null>(null)
  /** Tapis ouvert dans l'assistant pour être modifié (sinon : nouveau tapis). */
  const [tapisAModifier, setTapisAModifier] = useState<Tapis | undefined>()
  /** Change à chaque « Rejouer » : l'écran repart de zéro. */
  const [partie, setPartie] = useState(0)
  /** La dernière séance quittée alors que le jeune avait commencé : on peut encore y revenir. */
  const [seanceEffacee, setSeanceEffacee] = useState<{ tapis: Tapis; etat: EtatSeance } | null>(null)
  /** État de départ de l'écran (seulement quand on reprend une séance effacée). */
  const [etatDepart, setEtatDepart] = useState<EtatSeance | undefined>()

  /** Garde la séance qu'on quitte, si le jeune avait déjà rangé quelque chose. */
  function garder(etat: EtatSeance) {
    if (tapis && Object.keys(etat.placements).length > 0) setSeanceEffacee({ tapis, etat })
  }

  function reprendre() {
    if (!seanceEffacee) return
    preparerVoix()
    compter('seance_reprise')
    setTapis(seanceEffacee.tapis)
    setEtatDepart(seanceEffacee.etat)
    setSeanceEffacee(null)
    setPartie((n) => n + 1)
    setEcran('utilisation')
  }

  const allerAccueil = () => {
    setTapisAModifier(undefined)
    setEcran('accueil')
  }

  function utiliser(nouveau: Tapis) {
    preparerVoix() // dans le geste de l'éducateur : la voix pourra parler toute seule ensuite (iPad)
    compter('seance_lancee')
    setTapis(nouveau)
    setEtatDepart(undefined)
    setPartie((n) => n + 1)
    setEcran('utilisation')
  }

  function creer(aModifier?: Tapis) {
    setTapisAModifier(aModifier)
    setEcran('creation')
  }

  return (
    <FiletDeSecurite onReprendre={allerAccueil}>
      {ecran === 'accueil' && (
        <Accueil
          onNouveauTapis={() => creer()}
          {...(seanceEffacee ? { reprise: { question: seanceEffacee.tapis.question.texte, onReprendre: reprendre } } : {})}
        />
      )}
      {ecran === 'creation' && (
        <Creation
          key={tapisAModifier ? `modifier-${partie}` : 'nouveau'}
          {...(tapisAModifier ? { tapisInitial: tapisAModifier } : {})}
          onRetour={allerAccueil}
          onLancer={(nouveau) => {
            compter(tapisAModifier ? 'tapis_modifie' : 'tapis_cree')
            utiliser(nouveau)
          }}
        />
      )}
      {ecran === 'utilisation' && tapis && (
        <Utilisation
          key={partie}
          tapis={tapis}
          {...(etatDepart ? { etatInitial: etatDepart } : {})}
          {...(seanceEffacee ? { onRevenir: reprendre } : {})}
          onTerminer={(etat) => {
            garder(etat)
            allerAccueil()
          }}
          onRejouer={(etat) => {
            garder(etat)
            utiliser(tapis)
          }}
          onModifier={(etat) => {
            garder(etat)
            creer(tapis)
          }}
        />
      )}
    </FiletDeSecurite>
  )
}
