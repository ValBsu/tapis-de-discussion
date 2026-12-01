import type { ReactNode } from 'react'
import { useDroppable } from '@dnd-kit/core'
import type { Densite } from '../logique/tapis'
import type { NomSymbole, Zone } from '../types'
import { Symbole } from './Symbole'

interface Props {
  zone: Zone
  /** Texte de la zone (ex. « J’ai le droit »). */
  titre: string
  /** Symbole en haut de la zone (ex. cœur, coche…). */
  symbole: NomSymbole
  /** Plus la zone est remplie, plus les pictos sont petits. */
  densite: Densite
  /** Fond légèrement flouté pendant qu'un picto est proposé. */
  flou: boolean
  children: ReactNode
}

/** Une grande zone où l'on dépose les pictos (zone de dépôt, "drop zone"). */
export function ZoneChoix({ zone, titre, symbole, densite, flou, children }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: zone })
  // Quand le doigt survole la zone, elle redevient nette : le jeune voit où il va poser.
  const classes = [
    'zone',
    `zone--${zone}`,
    `zone--densite-${densite}`,
    flou && !isOver ? 'zone--floue' : '',
    isOver ? 'zone--survol' : '',
  ]
  return (
    <section ref={setNodeRef} className={classes.join(' ')} aria-label={titre}>
      <FondZone titre={titre} symbole={symbole} />
      <div className="zone__pictos">{children}</div>
    </section>
  )
}

export function FondZone({ titre, symbole }: { titre: string; symbole: NomSymbole }) {
  return (
    <div className="zone__fond" aria-hidden="true">
      <Symbole nom={symbole} className="zone__symbole" />
      <span className="zone__titre">{titre}</span>
    </div>
  )
}
