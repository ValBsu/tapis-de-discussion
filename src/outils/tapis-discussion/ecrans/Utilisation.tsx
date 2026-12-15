import { useEffect, useRef, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { GrosBouton } from '../../../commun/composants/GrosBouton'
import { ATTRIBUTION_ARASAAC } from '../../../commun/pictos/arasaac'
import { nomDeFichier, telechargerPdfEcran } from '../../../commun/pdf/telecharger-pdf'
import { compter } from '../../../commun/statistiques'
import { lectureAutoActivee, memoriserLectureAuto, parler, taire, voixDisponible } from '../../../commun/voix'
import { MenuSeance } from '../composants/MenuSeance'
import { IconeRetour } from '../../../commun/composants/IconeRetour'
import { CartePicto, CroixGlissable, CroixRouge, ID_CROIX, PictoGlissable, PREFIXE_BARRER } from '../composants/Picto'
import { EncartQuestion, IconeHautParleur } from '../composants/EncartQuestion'
import { FondZone, ZoneChoix } from '../composants/ZoneChoix'
import {
  barrer,
  densiteZone,
  estTermine,
  estUneZone,
  pictosABarrer,
  placer,
  propositionEnCours,
  propositionsDansZone,
  retirerBarre,
} from '../logique/tapis'
import type { Barres, EtatSeance, Placements, Tapis, Zone } from '../types'
import { SYMBOLES_PAR_DEFAUT, TEXTES_PAR_DEFAUT } from '../choix-reponses'
import '../tapis.css'

/**
 * Qu'est-ce qui est visé sous le doigt ?
 * - la croix rouge ne peut viser que des pictos à barrer ;
 * - un picto ne peut viser que des zones.
 * Pour la croix, si le doigt est juste à côté du picto, on accepte aussi un simple chevauchement.
 */
const detecterCible: CollisionDetection = (args) => {
  const croix = args.active.id === ID_CROIX
  const cibles = args.droppableContainers.filter((c) => String(c.id).startsWith(PREFIXE_BARRER) === croix)
  const sousLeDoigt = pointerWithin({ ...args, droppableContainers: cibles })
  if (sousLeDoigt.length > 0 || !croix) return sousLeDoigt
  return rectIntersection({ ...args, droppableContainers: cibles })
}

interface Props {
  tapis: Tapis
  /** Pour reprendre une séance effacée par erreur. */
  etatInitial?: EtatSeance
  /** Chaque sortie transmet l'état de la séance : l'app le garde pour pouvoir revenir en arrière. */
  onTerminer: (etat: EtatSeance) => void
  /** Recommencer le même tapis à zéro. */
  onRejouer: (etat: EtatSeance) => void
  /** Rouvrir le tapis dans l'assistant de création. */
  onModifier: (etat: EtatSeance) => void
  /** Si fourni : bouton « Revenir à la séance effacée », tant que le jeune n'a rien rangé. */
  onRevenir?: () => void
}

/** L'écran utilisé AVEC le jeune. */
export function Utilisation({ tapis, etatInitial, onTerminer, onRejouer, onModifier, onRevenir }: Props) {
  // L'état (state) : où chaque picto est posé, et lequel est en main.
  const [placements, setPlacements] = useState<Placements>(etatInitial?.placements ?? {})
  const [idEnMain, setIdEnMain] = useState<string | null>(null)
  // Étape finale : pictos de la zone rouge barrés par le jeune.
  const [barres, setBarres] = useState<Barres>(etatInitial?.barres ?? {})
  const [pdfEnCours, setPdfEnCours] = useState(false)
  const [menuOuvert, setMenuOuvert] = useState(false)
  const [lectureAuto, setLectureAuto] = useState(lectureAutoActivee)
  const tapisRef = useRef<HTMLElement>(null)
  /** Moment du dernier glisser : le « clic » qui suit un glisser ne doit rien lire. */
  const finDuDernierGlisser = useRef(0)
  const avecVoix = voixDisponible()

  // Le glisser ne démarre qu'après 8 px de mouvement : un simple effleurement ne déplace rien.
  const capteurs = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  const textes = tapis.textesZones ?? TEXTES_PAR_DEFAUT
  const symboles = tapis.symbolesZones ?? SYMBOLES_PAR_DEFAUT
  const enCours = propositionEnCours(tapis, placements)
  const termine = estTermine(tapis, placements)
  const pictoEnMain = tapis.propositions.find((p) => p.id === idEnMain)
  // Une fois tout rangé, le jeune barre un à un les pictos de la zone rouge avec la croix.
  const resteABarrer = termine ? pictosABarrer(tapis, placements, barres).length : 0
  const etapeCroix = resteABarrer > 0
  const toutFini = termine && !etapeCroix

  // Séance terminée : comptée une seule fois (pas si on reprend une séance déjà finie).
  const finComptee = useRef(etatInitial ? estTermine(tapis, etatInitial.placements) : false)
  useEffect(() => {
    if (toutFini && !finComptee.current) {
      finComptee.current = true
      compter('seance_terminee')
    }
  }, [toutFini])

  // Au début de la séance : lecture de la question, puis de la première image.
  useEffect(() => {
    if (!lectureAutoActivee()) return
    parler(tapis.question.texte)
    const premiere = propositionEnCours(tapis, etatInitial?.placements ?? {})
    if (premiere) parler(premiere.libelle, false)
    return taire
  }, [tapis, etatInitial])

  /** Lecture au toucher (pas juste après un glisser : ce n'était pas un toucher). */
  function lire(texte: string) {
    if (Date.now() - finDuDernierGlisser.current < 400) return
    parler(texte)
  }

  function basculerLectureAuto() {
    const active = !lectureAuto
    setLectureAuto(active)
    memoriserLectureAuto(active)
    if (active) parler('Lecture activée')
    else taire()
  }

  /** Le PDF reprend exactement le tapis affiché à la fin (sans les boutons). */
  async function telechargerPdf() {
    if (!tapisRef.current || pdfEnCours) return
    setMenuOuvert(false)
    setPdfEnCours(true)
    try {
      await telechargerPdfEcran(tapisRef.current, tapis.question.texte, nomDeFichier('tapis', tapis.question.texte))
      compter('pdf_telecharge')
    } catch {
      // Dernier recours : la fenêtre d'impression du navigateur (« Enregistrer au format PDF »).
      window.print()
    } finally {
      setPdfEnCours(false)
    }
  }

  function auDebutDuGlisser(evenement: DragStartEvent) {
    setIdEnMain(String(evenement.active.id))
  }

  function aLaFinDuGlisser(evenement: DragEndEvent) {
    setIdEnMain(null)
    finDuDernierGlisser.current = Date.now()
    const cible = evenement.over?.id
    const idGlisse = String(evenement.active.id)

    // La croix rouge lâchée sur un picto de la zone rouge : il est barré. La croix revient au milieu.
    if (idGlisse === ID_CROIX) {
      if (typeof cible === 'string' && cible.startsWith(PREFIXE_BARRER)) {
        setBarres((actuelles) => barrer(actuelles, cible.slice(PREFIXE_BARRER.length)))
      }
      return
    }

    // Lâché hors d'une zone (ou au milieu) : le picto revient simplement à sa place.
    if (!estUneZone(cible)) return
    const nouveaux = placer(placements, idGlisse, cible)
    setPlacements(nouveaux)
    // L'image suivante arrive : on la lit (le geste du jeune autorise la voix sur iPad).
    const suivante = propositionEnCours(tapis, nouveaux)
    if (lectureAuto && suivante && suivante.id !== enCours?.id) parler(suivante.libelle)
    // Un picto barré qui quitte la zone rouge perd sa croix.
    if (cible !== 'aimePas') setBarres((actuelles) => retirerBarre(actuelles, idGlisse))
  }

  /** Pour le PDF : les pictos posés par le jeune, en simple image (sans glisser-déposer). */
  function contenuZoneImpression(zone: Zone) {
    return propositionsDansZone(tapis, placements, zone).map((p) => (
      <CartePicto key={p.id} proposition={p} barre={zone === 'aimePas' && Boolean(barres[p.id])} />
    ))
  }

  // Pour le PDF : les pictos que le jeune n'a pas encore rangés restent au milieu.
  const nonPoses = tapis.propositions.filter((p) => placements[p.id] === undefined)

  /** Nombre de pictos posés dans une zone → taille des pictos (voir densiteZone). */
  function densite(zone: Zone) {
    return densiteZone(propositionsDansZone(tapis, placements, zone).length, zone)
  }

  function contenuZone(zone: Zone) {
    return propositionsDansZone(tapis, placements, zone).map((p) => (
      <PictoGlissable
        key={p.id}
        proposition={p}
        enMain={p.id === idEnMain}
        barre={zone === 'aimePas' && Boolean(barres[p.id])}
        accepteCroix={zone === 'aimePas' && etapeCroix && !barres[p.id]}
        className="picto--pose"
        onToucher={() => lire(p.libelle)}
      />
    ))
  }

  return (
    <DndContext
      sensors={capteurs}
      collisionDetection={detecterCible} // la cible = celle sous le doigt
      onDragStart={auDebutDuGlisser}
      onDragEnd={aLaFinDuGlisser}
      onDragCancel={() => setIdEnMain(null)}
    >
      <main className="tapis" ref={tapisRef}>
        <header className="tapis__haut">
          <div className="tapis__gauche">
            {avecVoix ? (
              <button
                className={`tapis__voix ${lectureAuto ? '' : 'tapis__voix--coupee'}`}
                type="button"
                onClick={basculerLectureAuto}
                aria-pressed={lectureAuto}
                title="Lire à voix haute la question et chaque nouvelle image"
                data-pdf-ignorer
              >
                <IconeHautParleur coupe={!lectureAuto} className="tapis__voix-icone" />
                {lectureAuto ? 'Lecture activée' : 'Lecture coupée'}
              </button>
            ) : null}
            {onRevenir && Object.keys(placements).length === 0 && (
              <button className="tapis__revenir" type="button" onClick={onRevenir} data-pdf-ignorer>
                <IconeRetour /> Revenir à la séance effacée
              </button>
            )}
          </div>
          {tapis.photoJeune ? (
            <img className="tapis__photo" src={tapis.photoJeune} alt="Photo du jeune" />
          ) : (
            <div className="tapis__photo tapis__photo--vide">Photo du jeune</div>
          )}
          <GrosBouton
            className="tapis__export"
            variante="secondaire"
            onClick={() => setMenuOuvert(true)}
            aria-haspopup="dialog"
            data-pdf-ignorer
          >
            Terminer
          </GrosBouton>
        </header>

        <div className="tapis__milieu">
          <ZoneChoix zone="aime" titre={textes.aime} symbole={symboles.aime} densite={densite('aime')} onToucher={() => lire(textes.aime)}>
            {contenuZone('aime')}
          </ZoneChoix>

          {/* Colonne du milieu : en haut le picto proposé (dans aucune zone tant qu'on ne l'a pas glissé),
              en bas la zone « Je ne sais pas ». */}
          <div className="tapis__colonne-milieu">
            <div className="tapis__centre">
              {enCours && (
                <div key={enCours.id} className="apparition">
                  <PictoGlissable
                    proposition={enCours}
                    taille="grande"
                    enMain={enCours.id === idEnMain}
                    onToucher={() => lire(enCours.libelle)}
                  />
                </div>
              )}
              {etapeCroix && (
                <div className="apparition">
                  <CroixGlissable enMain={idEnMain === ID_CROIX} />
                </div>
              )}
              {toutFini && (
                <div className="tapis__fin apparition" data-pdf-ignorer>
                  <GrosBouton onClick={telechargerPdf} disabled={pdfEnCours}>
                    {pdfEnCours ? 'Création du PDF…' : 'Télécharger le PDF'}
                  </GrosBouton>
                </div>
              )}
            </div>

            <ZoneChoix
              zone="neSaisPas"
              titre={textes.neSaisPas}
              symbole={symboles.neSaisPas}
              densite={densite('neSaisPas')} onToucher={() => lire(textes.neSaisPas)}
            >
              {contenuZone('neSaisPas')}
            </ZoneChoix>
          </div>

          <ZoneChoix
            zone="aimePas"
            titre={textes.aimePas}
            symbole={symboles.aimePas}
            densite={densite('aimePas')} onToucher={() => lire(textes.aimePas)}
          >
            {contenuZone('aimePas')}
          </ZoneChoix>
        </div>

        <footer className="tapis__bas">
          <EncartQuestion question={tapis.question} onLire={avecVoix ? () => lire(tapis.question.texte) : undefined} />
          <p className="tapis__attribution">{ATTRIBUTION_ARASAAC}</p>
        </footer>

        <section className="tapis tapis__impression" aria-label="Récapitulatif du tapis à imprimer">
          <header className="tapis__haut">
            <span aria-hidden="true" />
            {tapis.photoJeune ? (
              <img className="tapis__photo" src={tapis.photoJeune} alt="" />
            ) : (
              <div className="tapis__photo tapis__photo--vide">Photo du jeune</div>
            )}
            <span aria-hidden="true" />
          </header>

          <div className="tapis__milieu">
            <section className={`zone zone--aime zone--densite-${densite('aime')}`} aria-label={textes.aime}>
              <FondZone titre={textes.aime} symbole={symboles.aime} />
              <div className="zone__pictos">{contenuZoneImpression('aime')}</div>
            </section>

            <div className="tapis__colonne-milieu">
              {nonPoses.length > 0 && (
                <div className="tapis__centre tapis__centre--impression">
                  {nonPoses.map((proposition) => (
                    <CartePicto key={proposition.id} proposition={proposition} />
                  ))}
                </div>
              )}

              <section
                className={`zone zone--neSaisPas zone--densite-${densite('neSaisPas')}`}
                aria-label={textes.neSaisPas}
              >
                <FondZone titre={textes.neSaisPas} symbole={symboles.neSaisPas} />
                <div className="zone__pictos">{contenuZoneImpression('neSaisPas')}</div>
              </section>
            </div>

            <section className={`zone zone--aimePas zone--densite-${densite('aimePas')}`} aria-label={textes.aimePas}>
              <FondZone titre={textes.aimePas} symbole={symboles.aimePas} />
              <div className="zone__pictos">{contenuZoneImpression('aimePas')}</div>
            </section>
          </div>

          <footer className="tapis__bas">
            <EncartQuestion question={tapis.question} />
            <p className="tapis__attribution">{ATTRIBUTION_ARASAAC}</p>
          </footer>
        </section>
        <MenuSeance
          ouvert={menuOuvert}
          fini={toutFini}
          pdfEnCours={pdfEnCours}
          onFermer={() => setMenuOuvert(false)}
          onTelechargerPdf={telechargerPdf}
          onRejouer={() => onRejouer({ placements, barres })}
          onModifier={() => onModifier({ placements, barres })}
          onAccueil={() => onTerminer({ placements, barres })}
        />
      </main>

      {/* La copie du picto qui suit le doigt, au-dessus de tout. */}
      <DragOverlay dropAnimation={null}>
        {pictoEnMain && (
          <CartePicto
            proposition={pictoEnMain}
            taille="grande"
            barre={placements[pictoEnMain.id] === 'aimePas' && Boolean(barres[pictoEnMain.id])}
            className="picto--en-main"
          />
        )}
        {idEnMain === ID_CROIX && <CroixRouge className="croix__dessin croix--en-main" />}
      </DragOverlay>
    </DndContext>
  )
}
