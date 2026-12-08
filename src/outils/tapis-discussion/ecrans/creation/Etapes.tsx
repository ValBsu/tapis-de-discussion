import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { lireImageLocale } from '../../../../commun/pictos/image-locale'
import { importerPlusieursImages } from '../../../../commun/pictos/import-plusieurs'
import type { Image } from '../../../../commun/pictos/types'
import { Symbole } from '../../composants/Symbole'
import { JEUX_SYMBOLES, MODELES_REPONSES, type IdJeuSymboles } from '../../choix-reponses'
import { deplacer, EXEMPLES_QUESTIONS, type Brouillon } from '../../logique/creation'
import type { Proposition, SymbolesZones, TextesZones } from '../../types'
import { RecherchePictos } from './RecherchePictos'

export interface PropsEtape {
  brouillon: Brouillon
  modifier: (changement: (actuel: Brouillon) => Brouillon) => void
}

/** Petite bulle d'aide, toujours au même endroit, toujours le même ton. */
function Conseil({ children }: { children: ReactNode }) {
  return (
    <p className="conseil">
      <span className="conseil__icone" aria-hidden="true">
        i
      </span>
      <span>{children}</span>
    </p>
  )
}

/* ------------------------------------------------------------------ */
/* Étape 1 : la question                                               */
/* ------------------------------------------------------------------ */

export function EtapeQuestion({ brouillon, modifier }: PropsEtape) {
  const [chercherPicto, setChercherPicto] = useState(false)

  return (
    <div className="etape__contenu">
      <label className="champ">
        <span className="champ__etiquette">Votre question</span>
        <input
          className="champ__grand"
          value={brouillon.question}
          onChange={(e) => {
            const question = e.target.value
            modifier((b) => ({ ...b, question }))
          }}
          placeholder="Ex. : Qu’est-ce que tu aimes manger ?"
          maxLength={180}
          autoComplete="off"
        />
      </label>

      <div className="exemples">
        <p className="exemples__titre">Pas d’idée ? Touchez un exemple :</p>
        <ul className="exemples__liste">
          {EXEMPLES_QUESTIONS.map((exemple) => (
            <li key={exemple.question}>
              <button
                type="button"
                className={`puce ${brouillon.question === exemple.question ? 'puce--choisie' : ''}`}
                onClick={() =>
                  modifier((b) => ({ ...b, question: exemple.question, idReponses: exemple.idReponses }))
                }
              >
                {exemple.question}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <section className="bloc-facultatif" aria-labelledby="titre-picto-question">
        <div className="bloc-facultatif__entete">
          <div>
            <h3 id="titre-picto-question">
              Une image pour la question <span className="facultatif">facultatif</span>
            </h3>
            <p>Elle s’affiche à côté de la question, en bas du tapis.</p>
          </div>
          {brouillon.imageQuestion ? (
            <div className="vignette-choisie">
              <img src={brouillon.imageQuestion.src} alt="Image de la question" />
              <button
                type="button"
                className="bouton-discret"
                onClick={() => modifier(({ imageQuestion: _retiree, ...b }) => b)}
              >
                Retirer
              </button>
            </div>
          ) : (
            !chercherPicto && (
              <button type="button" className="bouton-discret" onClick={() => setChercherPicto(true)}>
                + Ajouter une image
              </button>
            )
          )}
        </div>
        {chercherPicto && !brouillon.imageQuestion && (
          <RecherchePictos
            etiquette="Chercher une image pour la question"
            exemple="Ex. : manger, cour, peur…"
            estChoisi={() => false}
            onToucher={(_picto, image) => {
              modifier((b) => ({ ...b, imageQuestion: image }))
              setChercherPicto(false)
            }}
          />
        )}
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Étape 2 : les réponses (texte et symbole des trois zones)           */
/* ------------------------------------------------------------------ */

function MiniZones({ textes, symboles }: { textes: TextesZones; symboles: SymbolesZones }) {
  return (
    <span className="mini-zones">
      <span className="mini-zones__zone mini-zones__zone--aime">
        <Symbole nom={symboles.aime} className="mini-zones__symbole" />
        {textes.aime || '…'}
      </span>
      <span className="mini-zones__zone mini-zones__zone--neSaisPas">
        <Symbole nom={symboles.neSaisPas} className="mini-zones__symbole" />
        {textes.neSaisPas || '…'}
      </span>
      <span className="mini-zones__zone mini-zones__zone--aimePas">
        <Symbole nom={symboles.aimePas} className="mini-zones__symbole" />
        {textes.aimePas || '…'}
      </span>
    </span>
  )
}

const ZONES_LIBRES = [
  ['aime', 'Zone verte, à gauche', 'Ex. : Je suis d’accord'],
  ['neSaisPas', 'Zone grise, au milieu', 'Ex. : Je ne sais pas'],
  ['aimePas', 'Zone rouge, à droite', 'Ex. : Je ne suis pas d’accord'],
] as const

export function EtapeReponses({ brouillon, modifier }: PropsEtape) {
  const libre = brouillon.idReponses === 'autre'
  return (
    <div className="etape__contenu">
      <div className="choix-reponses" role="radiogroup" aria-label="Réponses du tapis">
        {MODELES_REPONSES.map((modele) => {
          const choisi = brouillon.idReponses === modele.id
          return (
            <button
              key={modele.id}
              type="button"
              role="radio"
              aria-checked={choisi}
              className={`choix-reponse ${choisi ? 'choix-reponse--choisi' : ''}`}
              onClick={() => modifier((b) => ({ ...b, idReponses: modele.id }))}
            >
              <MiniZones textes={modele.textes} symboles={JEUX_SYMBOLES[modele.symboles]} />
            </button>
          )
        })}
        <button
          type="button"
          role="radio"
          aria-checked={libre}
          className={`choix-reponse choix-reponse--libre ${libre ? 'choix-reponse--choisi' : ''}`}
          onClick={() => modifier((b) => ({ ...b, idReponses: 'autre' }))}
        >
          <span className="choix-reponse__crayon" aria-hidden="true">
            ✎
          </span>
          J’écris mes propres réponses
        </button>
      </div>

      {libre && (
        <section className="bloc-facultatif" aria-labelledby="titre-reponses-libres">
          <h3 id="titre-reponses-libres">Vos réponses</h3>
          <div className="reponses-libres">
            {ZONES_LIBRES.map(([zone, etiquette, exemple]) => (
              <label className={`champ champ--${zone}`} key={zone}>
                <span className="champ__etiquette">{etiquette}</span>
                <input
                  value={brouillon.textesLibres[zone]}
                  onChange={(e) => {
                    const valeur = e.target.value
                    modifier((b) => ({ ...b, textesLibres: { ...b.textesLibres, [zone]: valeur } }))
                  }}
                  placeholder={exemple}
                  maxLength={40}
                />
              </label>
            ))}
          </div>
          <p className="champ__etiquette">Les symboles :</p>
          <div className="jeux-symboles" role="radiogroup" aria-label="Symboles des zones">
            {(Object.keys(JEUX_SYMBOLES) as IdJeuSymboles[]).map((id) => {
              const choisi = brouillon.symbolesLibres === id
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={choisi}
                  aria-label={`Symboles ${id}`}
                  className={`jeu-symboles ${choisi ? 'jeu-symboles--choisi' : ''}`}
                  onClick={() => modifier((b) => ({ ...b, symbolesLibres: id }))}
                >
                  <Symbole nom={JEUX_SYMBOLES[id].aime} className="jeu-symboles__vert" />
                  <Symbole nom={JEUX_SYMBOLES[id].neSaisPas} className="jeu-symboles__gris" />
                  <Symbole nom={JEUX_SYMBOLES[id].aimePas} className="jeu-symboles__rouge" />
                </button>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Étape 3 : les images que le jeune va ranger                         */
/* ------------------------------------------------------------------ */

function useNouvelId() {
  const compteur = useRef(0)
  return () => `proposition-${Date.now().toString(36)}-${compteur.current++}`
}

export function EtapeImages({ brouillon, modifier }: PropsEtape) {
  const nouvelId = useNouvelId()
  const [importEnCours, setImportEnCours] = useState(false)
  const [bilan, setBilan] = useState('')
  const [erreur, setErreur] = useState('')
  const [ignores, setIgnores] = useState<string[]>([])

  function ajouter(libelle: string, image?: Image) {
    const proposition: Proposition = { id: nouvelId(), libelle, ...(image ? { image } : {}) }
    modifier((b) => ({ ...b, propositions: [...b.propositions, proposition] }))
  }

  function retirer(id: string) {
    modifier((b) => ({ ...b, propositions: b.propositions.filter((p) => p.id !== id) }))
  }

  async function importer(evenement: ChangeEvent<HTMLInputElement>) {
    // On copie la liste AVANT de vider le champ (sinon elle disparaît).
    const fichiers = Array.from(evenement.currentTarget.files ?? [])
    evenement.currentTarget.value = ''
    if (fichiers.length === 0) return

    setErreur('')
    setBilan('')
    setIgnores([])
    setImportEnCours(true)
    try {
      const { images, ignores: refuses } = await importerPlusieursImages(fichiers)
      for (const image of images) ajouter(image.libelle, { src: image.src, source: 'externe' })
      setIgnores(refuses)
      if (images.length === 0) setErreur('Aucune image n’a pu être importée.')
      else setBilan(images.length === 1 ? '1 image ajoutée.' : `${images.length} images ajoutées.`)
    } catch (e: unknown) {
      setErreur(e instanceof Error ? e.message : 'Impossible de lire ces images.')
    } finally {
      setImportEnCours(false)
    }
  }

  const choisies = brouillon.propositions

  return (
    <div className="etape__contenu">
      <section className="panier" aria-labelledby="titre-panier">
        <h3 id="titre-panier">
          Images choisies <span className="panier__compte">{choisies.length}</span>
        </h3>
        {choisies.length === 0 ? (
          <p className="panier__vide">Les images que vous touchez arrivent ici.</p>
        ) : (
          <ul className="panier__liste">
            {choisies.map((p) => (
              <li key={p.id} className="panier__element">
                {p.image ? <img src={p.image.src} alt="" /> : <span className="panier__texte-seul">Aa</span>}
                <span className="panier__libelle">{p.libelle}</span>
                <button
                  type="button"
                  className="panier__retirer"
                  onClick={() => retirer(p.id)}
                  aria-label={`Enlever ${p.libelle}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <RecherchePictos
        etiquette="Chercher une image"
        exemple="Tapez un mot. Ex. : piscine, dessin, pâtes…"
        estChoisi={(image) => choisies.some((p) => p.image?.src === image.src)}
        onToucher={(picto, image) => {
          const deja = choisies.find((p) => p.image?.src === image.src)
          if (deja) retirer(deja.id)
          else ajouter(picto.libelle, image)
        }}
        onTexteSeul={(mot) => ajouter(mot)}
      />

      <details className="bloc-facultatif bloc-facultatif--repliable">
        <summary>
          <span>
            <strong>Utiliser mes propres images</strong>
            <span>Photos de l’appareil, plusieurs fichiers, un dossier ou un fichier ZIP</span>
          </span>
        </summary>
        <div className="import">
          <label className="bouton-fichier">
            <input
              type="file"
              accept="image/*,.zip,application/zip"
              multiple
              onChange={importer}
              disabled={importEnCours}
            />
            <span>{importEnCours ? 'Import en cours…' : 'Choisir des images'}</span>
          </label>
          <label className="bouton-fichier bouton-fichier--secondaire">
            <input
              type="file"
              // Attribut non standard (mais reconnu partout sur ordinateur) pour choisir un dossier.
              {...{ webkitdirectory: '' }}
              multiple
              onChange={importer}
              disabled={importEnCours}
            />
            <span>Choisir un dossier (ordinateur)</span>
          </label>
          <Conseil>
            Le nom du fichier devient le mot sous l’image (vous pourrez le changer à l’étape suivante). Les images sont
            rangées dans l’ordre de leur nom. 5 Mo maximum par image. Utilisez des images que vous avez le droit de
            réutiliser.
          </Conseil>
          {bilan && (
            <p className="message message--succes" role="status">
              {bilan}
            </p>
          )}
          {erreur && (
            <p className="message message--erreur" role="alert">
              {erreur}
            </p>
          )}
          {ignores.length > 0 && (
            <details className="ignores">
              <summary>{ignores.length === 1 ? '1 fichier ignoré' : `${ignores.length} fichiers ignorés`}</summary>
              <ul>
                {ignores.map((raison, index) => (
                  <li key={index}>{raison}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </details>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Étape 4 : vérifier, corriger, ajouter la photo                      */
/* ------------------------------------------------------------------ */

export function EtapeVerifier({ brouillon, modifier }: PropsEtape) {
  const [erreurPhoto, setErreurPhoto] = useState('')
  const [photoEnCours, setPhotoEnCours] = useState(false)

  async function importerPhoto(evenement: ChangeEvent<HTMLInputElement>) {
    const fichier = evenement.currentTarget.files?.[0]
    evenement.currentTarget.value = ''
    if (!fichier) return
    setErreurPhoto('')
    setPhotoEnCours(true)
    try {
      const photoJeune = await lireImageLocale(fichier)
      modifier((b) => ({ ...b, photoJeune }))
    } catch (e: unknown) {
      setErreurPhoto(e instanceof Error ? e.message : 'Impossible de lire cette photo.')
    } finally {
      setPhotoEnCours(false)
    }
  }

  function modifierLibelle(id: string, libelle: string) {
    modifier((b) => ({ ...b, propositions: b.propositions.map((p) => (p.id === id ? { ...p, libelle } : p)) }))
  }

  const propositions = brouillon.propositions

  return (
    <div className="etape__contenu">
      <section className="bloc-facultatif" aria-labelledby="titre-ordre">
        <h3 id="titre-ordre">Les images, dans l’ordre où le jeune les verra</h3>
        <p>Vous pouvez corriger le mot écrit sous chaque image et changer l’ordre avec les flèches.</p>
        <ol className="ordre">
          {propositions.map((p, index) => (
            <li key={p.id} className="ordre__element">
              <span className="ordre__numero" aria-hidden="true">
                {index + 1}
              </span>
              {p.image ? <img src={p.image.src} alt="" /> : <span className="panier__texte-seul">Aa</span>}
              <label className="ordre__mot">
                <span className="sr-only">Mot sous l’image {index + 1}</span>
                <input
                  value={p.libelle}
                  onChange={(e) => modifierLibelle(p.id, e.target.value)}
                  maxLength={80}
                  aria-invalid={!p.libelle.trim()}
                  placeholder="Écrivez un mot"
                />
              </label>
              <span className="ordre__actions">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => modifier((b) => ({ ...b, propositions: deplacer(b.propositions, index, -1) }))}
                  aria-label={`Monter ${p.libelle}`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={index === propositions.length - 1}
                  onClick={() => modifier((b) => ({ ...b, propositions: deplacer(b.propositions, index, 1) }))}
                  aria-label={`Descendre ${p.libelle}`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="ordre__retirer"
                  onClick={() =>
                    modifier((b) => ({ ...b, propositions: b.propositions.filter((autre) => autre.id !== p.id) }))
                  }
                  aria-label={`Enlever ${p.libelle}`}
                >
                  ×
                </button>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="bloc-facultatif" aria-labelledby="titre-photo">
        <div className="bloc-facultatif__entete">
          <div>
            <h3 id="titre-photo">
              Photo du jeune <span className="facultatif">facultatif</span>
            </h3>
            <p>Elle apparaît en haut du tapis. Elle reste sur cet appareil, rien n’est envoyé.</p>
          </div>
          {brouillon.photoJeune ? (
            <div className="vignette-choisie">
              <img className="vignette-choisie--ronde" src={brouillon.photoJeune} alt="Photo du jeune" />
              <button
                type="button"
                className="bouton-discret"
                onClick={() => modifier(({ photoJeune: _retiree, ...b }) => b)}
              >
                Retirer
              </button>
            </div>
          ) : (
            <label className="bouton-fichier bouton-fichier--secondaire">
              <input type="file" accept="image/*" onChange={importerPhoto} disabled={photoEnCours} />
              <span>{photoEnCours ? 'Import…' : '+ Ajouter une photo'}</span>
            </label>
          )}
        </div>
        {erreurPhoto && (
          <p className="message message--erreur" role="alert">
            {erreurPhoto}
          </p>
        )}
      </section>

      <Conseil>
        Pendant la séance : le jeune glisse chaque image dans une zone. À la fin, il barre avec la croix rouge les
        images de la zone rouge. Vous pourrez ensuite enregistrer le tapis en PDF.
      </Conseil>
    </div>
  )
}
