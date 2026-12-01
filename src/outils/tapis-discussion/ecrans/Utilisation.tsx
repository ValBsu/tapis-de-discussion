import { useState } from 'react'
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
import { CartePicto, CroixGlissable, CroixRouge, ID_CROIX, PictoGlissable, PREFIXE_BARRER } from '../composants/Picto'
import { EncartQuestion } from '../composants/EncartQuestion'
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
import type { Barres, Placements, Tapis, Zone } from '../types'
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
  onTerminer: () => void
}

/** L'écran utilisé AVEC le jeune. */
export function Utilisation({ tapis, onTerminer }: Props) {
  // L'état (state) : où chaque picto est posé, et lequel est en main.
  const [placements, setPlacements] = useState<Placements>({})
  const [idEnMain, setIdEnMain] = useState<string | null>(null)
  // Étape finale : pictos de la zone rouge barrés par le jeune.
  const [barres, setBarres] = useState<Barres>({})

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

  function auDebutDuGlisser(evenement: DragStartEvent) {
    setIdEnMain(String(evenement.active.id))
  }

  function aLaFinDuGlisser(evenement: DragEndEvent) {
    setIdEnMain(null)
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
    setPlacements((actuels) => placer(actuels, idGlisse, cible))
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
      <main className="tapis">
        <header className="tapis__haut">
          <button className="tapis__accueil" type="button" onClick={onTerminer}>
            Accueil
          </button>
          {tapis.photoJeune ? (
            <img className="tapis__photo" src={tapis.photoJeune} alt="Photo du jeune" />
          ) : (
            <div className="tapis__photo tapis__photo--vide">Photo du jeune</div>
          )}
          <GrosBouton
            className="tapis__export"
            variante="secondaire"
            onClick={() => window.print()}
            title="Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF »."
          >
            Exporter en PDF
          </GrosBouton>
        </header>

        <div className="tapis__milieu">
          <ZoneChoix zone="aime" titre={textes.aime} symbole={symboles.aime} densite={densite('aime')} flou={!toutFini}>
            {contenuZone('aime')}
          </ZoneChoix>

          {/* Colonne du milieu : en haut le picto proposé (dans aucune zone tant qu'on ne l'a pas glissé),
              en bas la zone « Je ne sais pas ». */}
          <div className="tapis__colonne-milieu">
            <div className="tapis__centre">
              {enCours && (
                <div key={enCours.id} className="apparition">
                  <PictoGlissable proposition={enCours} taille="grande" enMain={enCours.id === idEnMain} />
                </div>
              )}
              {etapeCroix && (
                <div className="apparition">
                  <CroixGlissable enMain={idEnMain === ID_CROIX} />
                </div>
              )}
              {toutFini && (
                <div className="tapis__fin apparition">
                  <GrosBouton variante="secondaire" onClick={onTerminer}>
                    Terminer
                  </GrosBouton>
                </div>
              )}
            </div>

            <ZoneChoix
              zone="neSaisPas"
              titre={textes.neSaisPas}
              symbole={symboles.neSaisPas}
              densite={densite('neSaisPas')}
              flou={!toutFini}
            >
              {contenuZone('neSaisPas')}
            </ZoneChoix>
          </div>

          <ZoneChoix
            zone="aimePas"
            titre={textes.aimePas}
            symbole={symboles.aimePas}
            densite={densite('aimePas')}
            flou={!termine}
          >
            {contenuZone('aimePas')}
          </ZoneChoix>
        </div>

        <footer className="tapis__bas">
          <EncartQuestion question={tapis.question} />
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
