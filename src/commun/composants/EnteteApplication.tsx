import { cameFromToolbox, TOOLBOX_URL } from '../boite-a-outils'

interface Props {
  onRetour?: () => void
}

export function EnteteApplication({ onRetour }: Props) {
  const depuisBoite = cameFromToolbox()
  return (
    <header className="app-entete">
      <div className="app-entete__marque">
        <span className="app-entete__icone" aria-hidden="true">
          T
        </span>
        <div>
          <strong>Tapis de discussion</strong>
          <span>Communication simplifiée</span>
        </div>
      </div>
      {(onRetour || depuisBoite) && (
        <div className="app-entete__actions">
          {depuisBoite && (
            <a
              className="app-entete__boite"
              href={TOOLBOX_URL}
              title="Revenir à la boîte à outils"
              aria-label="Revenir à la boîte à outils"
            >
              <span aria-hidden="true">←</span>
              <span className="app-entete__boite-texte">Boîte à outils</span>
            </a>
          )}
          {onRetour && (
            <button className="app-entete__retour" type="button" onClick={onRetour}>
              Retour à l’accueil
            </button>
          )}
        </div>
      )}
    </header>
  )
}
