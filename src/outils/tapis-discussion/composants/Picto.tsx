import { useState } from 'react'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import type { Proposition } from '../types'

interface CarteProps {
  proposition: Proposition
  taille?: 'normale' | 'grande'
  /** Vrai quand le jeune a posé la croix rouge sur ce picto. */
  barre?: boolean
  className?: string
}

/** L'apparence d'un picto (image + mot), sans comportement. */
export function CartePicto({ proposition, taille = 'normale', barre = false, className = '' }: CarteProps) {
  // Si l'image ne charge pas (pas de réseau…), on garde le mot : le tapis reste utilisable.
  const [imageCassee, setImageCassee] = useState(false)
  return (
    <div
      className={`picto picto--${taille} ${!proposition.image ? 'picto--texte-seul' : ''} ${barre ? 'picto--barre' : ''} ${className}`}
    >
      {proposition.image && (
        // La croix ne couvre que l'image : le mot reste lisible pour le débriefing.
        <div className="picto__visuel">
          {imageCassee ? (
            <div className="picto__secours" aria-hidden="true">
              ?
            </div>
          ) : (
            <img src={proposition.image.src} alt="" draggable={false} onError={() => setImageCassee(true)} />
          )}
          {barre && <CroixRouge className="picto__croix" fine />}
        </div>
      )}
      <span className="picto__libelle">{proposition.libelle}</span>
      {barre && !proposition.image && <CroixRouge className="picto__croix picto__croix--texte" fine />}
    </div>
  )
}

interface GlissableProps extends CarteProps {
  /** Vrai pendant que CE picto est dans la main du jeune (on affiche alors un fantôme à sa place). */
  enMain: boolean
  /** Vrai pendant l'étape de la croix : on peut lâcher la croix sur ce picto. */
  accepteCroix?: boolean
  /** Simple toucher (sans glisser) : par exemple lire le mot à voix haute. */
  onToucher?: () => void
}

/** Préfixe des cibles « barrer ce picto » (pour les distinguer des zones). */
export const PREFIXE_BARRER = 'barrer:'

/** Un picto que le jeune peut prendre et glisser (glisser-déposer, "drag and drop"). */
export function PictoGlissable({
  proposition,
  taille,
  barre,
  enMain,
  accepteCroix = false,
  className = '',
  onToucher,
}: GlissableProps) {
  const glisser = useDraggable({ id: proposition.id })
  // Le même picto peut aussi recevoir la croix rouge (cible de dépôt).
  const cible = useDroppable({ id: PREFIXE_BARRER + proposition.id, disabled: !accepteCroix })
  return (
    <div
      ref={(element) => {
        glisser.setNodeRef(element)
        cible.setNodeRef(element)
      }}
      {...glisser.listeners}
      {...glisser.attributes}
      onClick={
        onToucher
          ? (e) => {
              e.stopPropagation() // la zone autour ne lit pas son titre en plus
              onToucher()
            }
          : undefined
      }
      aria-label={barre ? `${proposition.libelle}, barré` : `${proposition.libelle}, à glisser dans une zone`}
      className={`glissable ${enMain ? 'glissable--fantome' : ''} ${accepteCroix && cible.isOver ? 'glissable--vise' : ''}`}
    >
      <CartePicto proposition={proposition} taille={taille} barre={barre} className={className} />
    </div>
  )
}

/** Identifiant de la croix rouge dans le glisser-déposer. */
export const ID_CROIX = '__croix-rouge__'

/** La grosse croix rouge que le jeune glisse sur les pictos de la zone rouge. */
export function CroixGlissable({ enMain }: { enMain: boolean }) {
  const { setNodeRef, listeners, attributes } = useDraggable({ id: ID_CROIX })
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      aria-label="Croix rouge, à glisser sur chaque picto de la zone rouge"
      className={`glissable croix ${enMain ? 'glissable--fantome' : ''}`}
    >
      <CroixRouge className="croix__dessin" />
    </div>
  )
}

/**
 * Croix rouge dessinée en SVG (contour blanc : visible sur n'importe quelle image).
 * « fine » : la croix posée sur un picto barré, plus mince pour qu'on voie encore l'image dessous.
 */
export function CroixRouge({ className = '', fine = false }: { className?: string; fine?: boolean }) {
  const [blanc, rouge] = fine ? [12, 7] : [26, 16]
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M18 18L82 82M82 18L18 82" stroke="#fff" strokeWidth={blanc} strokeLinecap="round" />
      <path d="M18 18L82 82M82 18L18 82" stroke="var(--rouge)" strokeWidth={rouge} strokeLinecap="round" />
    </svg>
  )
}
