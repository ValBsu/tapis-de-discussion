import { GrosBouton } from '../commun/composants/GrosBouton'
import { EnteteApplication } from '../commun/composants/EnteteApplication'
import { IconeRetour } from '../commun/composants/IconeRetour'
import { ATTRIBUTION_ARASAAC } from '../commun/pictos/arasaac'

interface Props {
  onNouveauTapis: () => void
  /** Une séance a été quittée en cours de route : on propose de la reprendre. */
  reprise?: { question: string; onReprendre: () => void }
}

/** Écran d'accueil : la liste des outils de la boîte. */
export function Accueil({ onNouveauTapis, reprise }: Props) {
  return (
    <main className="page accueil">
      <EnteteApplication />

      {reprise && (
        <section className="reprise" aria-labelledby="titre-reprise">
          <span className="reprise__icone">
            <IconeRetour />
          </span>
          <div className="reprise__texte">
            <h2 id="titre-reprise">Une séance a été interrompue</h2>
            <p>« {reprise.question} » — les réponses du jeune sont encore là.</p>
          </div>
          <GrosBouton onClick={reprise.onReprendre}>Reprendre la séance</GrosBouton>
        </section>
      )}

      <section className="accueil__hero">
        <div className="accueil__texte">
          <p className="accueil__surtitre">Un support visuel pour échanger</p>
          <h1>Le tapis de discussion</h1>
          <p>
            Préparez une question et des pictogrammes, puis aidez le jeune à exprimer ce qu’il aime ou
            n’aime pas.
          </p>
        </div>
        <div className="outil__actions">
          <GrosBouton onClick={onNouveauTapis}>Créer un tapis</GrosBouton>
        </div>
      </section>

      <footer className="accueil__pied">
        <p className="page__mention">{ATTRIBUTION_ARASAAC}</p>
        {/* Lien normal (pas React) : la page /admin est servie par le serveur, avec sa connexion. */}
        <a className="accueil__admin" href="/admin">
          Admin
        </a>
      </footer>
    </main>
  )
}
