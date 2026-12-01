import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { GrosBouton } from '../../../commun/composants/GrosBouton'
import { EnteteApplication } from '../../../commun/composants/EnteteApplication'
import { imageArasaac, rechercherPictogrammes, type PictoArasaac } from '../../../commun/pictos/arasaac'
import { lireImageLocale } from '../../../commun/pictos/image-locale'
import { importerPlusieursImages } from '../../../commun/pictos/import-plusieurs'
import type { Image } from '../../../commun/pictos/types'
import { Symbole } from '../composants/Symbole'
import { JEUX_SYMBOLES, MODELES_REPONSES, TEXTES_PAR_DEFAUT, type IdJeuSymboles } from '../choix-reponses'
import type { Proposition, SymbolesZones, Tapis, TextesZones } from '../types'
import './creation.css'

interface Props {
  onRetour: () => void
  onLancer: (tapis: Tapis) => void
}

/** Préparation d'un tapis avec une question et des pictogrammes ARASAAC. */
export function Creation({ onRetour, onLancer }: Props) {
  const compteurPropositions = useRef(0)
  const [question, setQuestion] = useState('')
  const [imageQuestion, setImageQuestion] = useState<Image | undefined>()
  const [photoJeune, setPhotoJeune] = useState<string>()
  /** Identifiant d'un modèle de réponses, ou « autre » pour des textes libres. */
  const [idReponses, setIdReponses] = useState(MODELES_REPONSES[0].id)
  const [symbolesLibres, setSymbolesLibres] = useState<IdJeuSymboles>('pouces')
  const [textesLibres, setTextesLibres] = useState<TextesZones>({ aime: '', neSaisPas: 'Je ne sais pas', aimePas: '' })
  const [texteProposition, setTexteProposition] = useState('')
  const [terme, setTerme] = useState('')
  const [resultats, setResultats] = useState<PictoArasaac[]>([])
  const [propositions, setPropositions] = useState<Proposition[]>([])
  const [rechercheEnCours, setRechercheEnCours] = useState(false)
  const [rechercheEffectuee, setRechercheEffectuee] = useState(false)
  const [erreurRecherche, setErreurRecherche] = useState('')
  const [erreurImage, setErreurImage] = useState('')
  const [bilanImport, setBilanImport] = useState('')
  const [fichiersIgnores, setFichiersIgnores] = useState<string[]>([])
  const [importImageEnCours, setImportImageEnCours] = useState(false)
  const [erreurPhoto, setErreurPhoto] = useState('')
  const [importPhotoEnCours, setImportPhotoEnCours] = useState(false)

  async function lancerRecherche(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    if (!terme.trim()) return

    setRechercheEnCours(true)
    setRechercheEffectuee(false)
    setErreurRecherche('')
    setResultats([])
    try {
      setResultats(await rechercherPictogrammes(terme))
      setRechercheEffectuee(true)
    } catch (erreur: unknown) {
      setErreurRecherche(
        erreur instanceof Error
          ? erreur.message
          : 'La recherche ARASAAC est indisponible. Vérifiez votre connexion et réessayez.',
      )
      setResultats([])
    } finally {
      setRechercheEnCours(false)
    }
  }

  function ajouterProposition(libelle: string, image?: Image) {
    const id = `proposition-${compteurPropositions.current++}`
    setPropositions((actuelles) => [
      ...actuelles,
      {
        id,
        libelle,
        ...(image ? { image } : {}),
      },
    ])
  }

  function ajouterPicto(picto: PictoArasaac) {
    ajouterProposition(picto.libelle, imageArasaac(picto.id))
  }

  function ajouterTexte(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const libelle = texteProposition.trim()
    if (!libelle) return

    ajouterProposition(libelle)
    setTexteProposition('')
  }

  /** Une ou plusieurs images, un dossier entier ou un fichier ZIP. */
  async function importerImages(evenement: ChangeEvent<HTMLInputElement>) {
    // On copie la liste AVANT de vider le champ (sinon elle disparaît).
    const fichiers = Array.from(evenement.currentTarget.files ?? [])
    evenement.currentTarget.value = ''
    if (fichiers.length === 0) return

    setErreurImage('')
    setBilanImport('')
    setFichiersIgnores([])
    setImportImageEnCours(true)
    try {
      const { images, ignores } = await importerPlusieursImages(fichiers)
      for (const image of images) ajouterProposition(image.libelle, { src: image.src, source: 'externe' })
      setFichiersIgnores(ignores)
      if (images.length === 0) {
        setErreurImage('Aucune image n’a pu être importée.')
      } else {
        setBilanImport(images.length === 1 ? '1 image ajoutée.' : `${images.length} images ajoutées.`)
      }
    } catch (erreur: unknown) {
      setErreurImage(erreur instanceof Error ? erreur.message : 'Impossible de lire ces images.')
    } finally {
      setImportImageEnCours(false)
    }
  }

  async function importerPhoto(evenement: ChangeEvent<HTMLInputElement>) {
    const fichier = evenement.currentTarget.files?.[0]
    evenement.currentTarget.value = ''
    if (!fichier) return

    setErreurPhoto('')
    setImportPhotoEnCours(true)
    try {
      setPhotoJeune(await lireImageLocale(fichier))
    } catch (erreur: unknown) {
      setErreurPhoto(erreur instanceof Error ? erreur.message : 'Impossible de lire cette photo.')
    } finally {
      setImportPhotoEnCours(false)
    }
  }

  function modifierLibelle(id: string, libelle: string) {
    setPropositions((actuelles) =>
      actuelles.map((proposition) => (proposition.id === id ? { ...proposition, libelle } : proposition)),
    )
  }

  const textesLibresComplets = Boolean(
    textesLibres.aime.trim() && textesLibres.neSaisPas.trim() && textesLibres.aimePas.trim(),
  )
  const reponsesValides = idReponses !== 'autre' || textesLibresComplets

  function textesChoisis(): TextesZones {
    if (idReponses === 'autre') {
      return {
        aime: textesLibres.aime.trim(),
        neSaisPas: textesLibres.neSaisPas.trim(),
        aimePas: textesLibres.aimePas.trim(),
      }
    }
    return MODELES_REPONSES.find((modele) => modele.id === idReponses)?.textes ?? TEXTES_PAR_DEFAUT
  }

  function symbolesChoisis(): SymbolesZones {
    if (idReponses === 'autre') return JEUX_SYMBOLES[symbolesLibres]
    const modele = MODELES_REPONSES.find((m) => m.id === idReponses)
    return JEUX_SYMBOLES[modele?.symboles ?? 'pouces']
  }

  function lancerTapis() {
    const texte = question.trim()
    if (!texte || propositions.length === 0 || !reponsesValides) return

    onLancer({
      question: { texte, ...(imageQuestion ? { image: imageQuestion } : {}) },
      textesZones: textesChoisis(),
      symbolesZones: symbolesChoisis(),
      ...(photoJeune ? { photoJeune } : {}),
      propositions,
    })
  }

  const imagesAjoutees = new Set(
    propositions.flatMap((proposition) => (proposition.image ? [proposition.image.src] : [])),
  )

  return (
    <main className="page creation">
      <EnteteApplication onRetour={onRetour} />
      <header className="creation__entete">
        <h1>Préparer un tapis</h1>
        <p>Choisissez la question, une photo facultative, puis les propositions à ranger.</p>
      </header>

      <section className="creation__section" aria-labelledby="titre-question">
        <h2 id="titre-question">1. La question affichée en bas du tapis</h2>
        <label className="creation__champ">
          Question de départ
          <input
            value={question}
            onChange={(evenement) => setQuestion(evenement.target.value)}
            placeholder="Ex. : Qu’est-ce que tu as aimé aujourd’hui ?"
            maxLength={180}
          />
        </label>
        <div className="creation__photo">
          <label className="creation__import">
            <span>Photo du jeune (facultative)</span>
            <input type="file" accept="image/*" onChange={importerPhoto} disabled={importPhotoEnCours} />
          </label>
          <p className="creation__aide-image">La photo reste sur cet appareil et apparaît en haut du tapis.</p>
          {importPhotoEnCours && <p className="creation__message">Import de la photo…</p>}
          {erreurPhoto && (
            <p className="creation__message creation__message--erreur" role="alert">
              {erreurPhoto}
            </p>
          )}
          {photoJeune && (
            <div className="creation__apercu-photo">
              <img src={photoJeune} alt="Aperçu de la photo du jeune" />
              <button type="button" onClick={() => setPhotoJeune(undefined)}>
                Retirer la photo
              </button>
            </div>
          )}
        </div>
        {imageQuestion && (
          <div className="creation__image-question">
            <img src={imageQuestion.src} alt="Picto de la question" />
            <span>Picto de la question</span>
            <button type="button" onClick={() => setImageQuestion(undefined)}>
              Retirer
            </button>
          </div>
        )}
      </section>

      <section className="creation__section" aria-labelledby="titre-reponses">
        <h2 id="titre-reponses">2. Les réponses du tapis</h2>
        <p className="creation__message">Texte des zones : à gauche (vert), au milieu, à droite (rouge).</p>
        <div className="creation__reponses" role="radiogroup" aria-labelledby="titre-reponses">
          {MODELES_REPONSES.map((modele) => (
            <label
              key={modele.id}
              className={`creation__reponse ${idReponses === modele.id ? 'creation__reponse--choisie' : ''}`}
            >
              <input
                type="radio"
                name="reponses"
                value={modele.id}
                checked={idReponses === modele.id}
                onChange={() => setIdReponses(modele.id)}
              />
              <span className="creation__reponse-vert">
                <Symbole nom={JEUX_SYMBOLES[modele.symboles].aime} className="creation__symbole" />
                {modele.textes.aime}
              </span>
              <span className="creation__reponse-milieu">
                <Symbole nom={JEUX_SYMBOLES[modele.symboles].neSaisPas} className="creation__symbole" />
                {modele.textes.neSaisPas}
              </span>
              <span className="creation__reponse-rouge">
                <Symbole nom={JEUX_SYMBOLES[modele.symboles].aimePas} className="creation__symbole" />
                {modele.textes.aimePas}
              </span>
            </label>
          ))}
          <label className={`creation__reponse ${idReponses === 'autre' ? 'creation__reponse--choisie' : ''}`}>
            <input
              type="radio"
              name="reponses"
              value="autre"
              checked={idReponses === 'autre'}
              onChange={() => setIdReponses('autre')}
            />
            <span>Autre : j’écris mes réponses</span>
          </label>
        </div>
        {idReponses === 'autre' && (
          <div className="creation__reponses-libres">
            {(
              [
                ['aime', 'Zone verte (gauche)', 'Ex. : Je suis d’accord'],
                ['neSaisPas', 'Zone du milieu', 'Ex. : Je ne sais pas'],
                ['aimePas', 'Zone rouge (droite)', 'Ex. : Je ne suis pas d’accord'],
              ] as const
            ).map(([zone, etiquette, exemple]) => (
              <label className="creation__champ" key={zone}>
                {etiquette}
                <input
                  value={textesLibres[zone]}
                  onChange={(evenement) => {
                    const valeur = evenement.target.value
                    setTextesLibres((actuels) => ({ ...actuels, [zone]: valeur }))
                  }}
                  placeholder={exemple}
                  maxLength={40}
                />
              </label>
            ))}
          </div>
        )}
        {idReponses === 'autre' && (
          <div className="creation__jeux-symboles" role="radiogroup" aria-label="Symboles des zones">
            <span>Symboles :</span>
            {(Object.keys(JEUX_SYMBOLES) as IdJeuSymboles[]).map((id) => (
              <label
                key={id}
                className={`creation__jeu-symboles ${symbolesLibres === id ? 'creation__reponse--choisie' : ''}`}
              >
                <input
                  type="radio"
                  name="symboles"
                  value={id}
                  checked={symbolesLibres === id}
                  onChange={() => setSymbolesLibres(id)}
                />
                <Symbole nom={JEUX_SYMBOLES[id].aime} className="creation__symbole creation__reponse-vert" />
                <Symbole nom={JEUX_SYMBOLES[id].neSaisPas} className="creation__symbole creation__reponse-milieu" />
                <Symbole nom={JEUX_SYMBOLES[id].aimePas} className="creation__symbole creation__reponse-rouge" />
              </label>
            ))}
          </div>
        )}
      </section>

      <section className="creation__ajout" aria-labelledby="titre-ajout">
        <h2 id="titre-ajout">3. Ajouter des propositions</h2>
        <div className="creation__options">
          <article className="creation__option" aria-labelledby="titre-arasaac">
            <header className="creation__option-entete">
              <span>1</span>
              <div>
                <h3 id="titre-arasaac">Picto ARASAAC</h3>
                <p>Choisissez un pictogramme dans la bibliothèque.</p>
              </div>
            </header>
            <form className="creation__recherche" onSubmit={lancerRecherche}>
              <label className="creation__champ">
                Rechercher dans ARASAAC
                <input
                  value={terme}
                  onChange={(evenement) => setTerme(evenement.target.value)}
                  placeholder="Ex. : jouer au ballon"
                  maxLength={80}
                />
              </label>
              <GrosBouton type="submit" disabled={!terme.trim() || rechercheEnCours}>
                {rechercheEnCours ? 'Recherche…' : 'Rechercher'}
              </GrosBouton>
            </form>

            {erreurRecherche && (
              <p className="creation__message creation__message--erreur" role="alert">
                {erreurRecherche}
              </p>
            )}
            {resultats.length > 0 && (
              <>
                <h4>Résultats — touchez pour ajouter</h4>
                <ul className="creation__resultats">
                  {resultats.slice(0, 24).map((picto, index) => {
                    const image = imageArasaac(picto.id)
                    const dejaAjoute = imagesAjoutees.has(image.src)
                    return (
                      <li className="creation__resultat" key={`${picto.id}-${index}`}>
                        <img src={image.src} alt="" loading="lazy" />
                        <span>{picto.libelle}</span>
                        <div className="creation__actions-picto">
                          <button
                            type="button"
                            disabled={dejaAjoute}
                            onClick={() => ajouterPicto(picto)}
                            aria-label={`Ajouter ${picto.libelle} au tapis`}
                          >
                            {dejaAjoute ? 'Ajouté' : 'Ajouter'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setImageQuestion(image)}
                            aria-label={`Utiliser ${picto.libelle} pour illustrer la question`}
                          >
                            Question
                          </button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
            {rechercheEffectuee && resultats.length === 0 && (
              <p className="creation__message">Aucun pictogramme trouvé. Essayez un autre mot.</p>
            )}
          </article>

          <article className="creation__option" aria-labelledby="titre-texte">
            <header className="creation__option-entete">
              <span>2</span>
              <div>
                <h3 id="titre-texte">Texte seul</h3>
                <p>Ajoutez une proposition qui s’affichera sans image.</p>
              </div>
            </header>
            <form className="creation__texte" onSubmit={ajouterTexte}>
              <label className="creation__champ">
                Votre proposition
                <input
                  value={texteProposition}
                  onChange={(evenement) => setTexteProposition(evenement.target.value)}
                  placeholder="Ex. : Faire une pause"
                  maxLength={80}
                />
              </label>
              <GrosBouton type="submit" disabled={!texteProposition.trim()}>
                Ajouter le texte
              </GrosBouton>
            </form>
          </article>

          <article className="creation__option" aria-labelledby="titre-image">
            <header className="creation__option-entete">
              <span>3</span>
              <div>
                <h3 id="titre-image">Images</h3>
                <p>Importez une ou plusieurs images, un dossier entier ou un fichier ZIP.</p>
              </div>
            </header>
            <label className="creation__import">
              <span>{importImageEnCours ? 'Import en cours…' : 'Choisir des images ou un fichier ZIP'}</span>
              <input
                type="file"
                accept="image/*,.zip,application/zip"
                multiple
                onChange={importerImages}
                disabled={importImageEnCours}
              />
            </label>
            <label className="creation__import">
              <span>Ou choisir un dossier entier (ordinateur)</span>
              <input
                type="file"
                // Attribut non standard (mais reconnu partout sur ordinateur) pour choisir un dossier.
                {...{ webkitdirectory: '' }}
                multiple
                onChange={importerImages}
                disabled={importImageEnCours}
              />
            </label>
            <p className="creation__aide-image">
              Les images sont ajoutées dans l’ordre de leur nom (« 1-foot.png », « 2-courir.png »…) et le nom du fichier
              devient le texte sous le picto, modifiable ensuite. 5 Mo maximum par image, 100 images par import ;
              utilisez des images que vous avez le droit de réutiliser.
            </p>
            {bilanImport && (
              <p className="creation__message" role="status">
                {bilanImport}
              </p>
            )}
            {fichiersIgnores.length > 0 && (
              <details className="creation__ignores">
                <summary>
                  {fichiersIgnores.length === 1 ? '1 fichier ignoré' : `${fichiersIgnores.length} fichiers ignorés`}
                </summary>
                <ul>
                  {fichiersIgnores.map((raison, index) => (
                    <li key={index}>{raison}</li>
                  ))}
                </ul>
              </details>
            )}
            {erreurImage && (
              <p className="creation__message creation__message--erreur" role="alert">
                {erreurImage}
              </p>
            )}
          </article>
        </div>
      </section>

      <section className="creation__section" aria-labelledby="titre-selection">
        <h2 id="titre-selection">4. Propositions du tapis ({propositions.length})</h2>
        {propositions.length === 0 ? (
          <p className="creation__message">Aucune proposition ajoutée pour le moment.</p>
        ) : (
          <ul className="creation__selection">
            {propositions.map((proposition) => (
              <li className="creation__selection-item" key={proposition.id}>
                {proposition.image ? (
                  <img src={proposition.image.src} alt="" />
                ) : (
                  <span className="creation__sans-image" aria-label="Proposition texte seul">
                    Texte
                  </span>
                )}
                <label>
                  <span>Texte sous le picto</span>
                  <input
                    value={proposition.libelle}
                    onChange={(evenement) => modifierLibelle(proposition.id, evenement.target.value)}
                    maxLength={80}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setPropositions((actuelles) => actuelles.filter((element) => element.id !== proposition.id))
                  }
                  aria-label={`Supprimer ${proposition.libelle}`}
                >
                  Supprimer
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="creation__pied">
        <GrosBouton onClick={lancerTapis} disabled={!question.trim() || propositions.length === 0 || !reponsesValides}>
          Créer et utiliser le tapis
        </GrosBouton>
      </footer>
    </main>
  )
}
