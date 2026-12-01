// Les symboles dessinés en haut des zones (pouce, cœur, coche, visage…).
// Dessinés en SVG : même rendu sur tous les appareils, contrairement aux émojis.
// Ils prennent la couleur du texte autour d'eux (currentColor).

import type { ReactNode } from 'react'
import type { NomSymbole } from '../types'

const TRAIT = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const POUCE =
  'M2 21h4V9H2v12zm20-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L13.17 1 6.59 7.59C6.22 7.95 6 8.45 6 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z'
const COEUR =
  'M12 21s-7.5-4.6-9.5-9.3C1 8.2 3.2 4.5 6.8 4.5c2.2 0 3.6 1.2 5.2 3 1.6-1.8 3-3 5.2-3 3.6 0 5.8 3.7 4.3 7.2C19.5 16.4 12 21 12 21z'
const ETOILE = '12,2.5 14.9,8.6 21.5,9.3 16.5,13.8 17.9,20.4 12,17 6.1,20.4 7.5,13.8 2.5,9.3 9.1,8.6'
const QUESTION =
  'M11.07 12.85c.77-1.39 2.25-2.21 3.11-3.44.91-1.29.4-3.7-2.18-3.7-1.69 0-2.52 1.28-2.87 2.34L6.54 6.96C7.25 4.83 9.18 3 11.99 3c2.35 0 3.96 1.07 4.78 2.41.7 1.15 1.11 3.3.03 4.9-1.2 1.77-2.35 2.31-2.97 3.45-.25.46-.35.76-.35 2.24h-2.89c-.01-.78-.13-2.05.48-3.15zM14 20c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2z'

/** Visage : cercle + yeux, la bouche change. */
function Visage({ bouche }: { bouche: ReactNode }) {
  return (
    <>
      <circle cx="12" cy="12" r="10" {...TRAIT} />
      <circle cx="8.5" cy="9.5" r="1.3" fill="currentColor" />
      <circle cx="15.5" cy="9.5" r="1.3" fill="currentColor" />
      {bouche}
    </>
  )
}

function dessin(nom: NomSymbole) {
  switch (nom) {
    case 'pouceHaut':
      return <path fill="currentColor" d={POUCE} />
    case 'pouceBas':
      return <path fill="currentColor" d={POUCE} transform="rotate(180 12 12)" />
    case 'coeur':
      return <path fill="currentColor" d={COEUR} />
    case 'coeurBarre':
      return (
        <>
          <path {...TRAIT} d={COEUR} />
          <path {...TRAIT} d="M3 3l18 18" strokeWidth={2.4} />
        </>
      )
    case 'coche':
      return (
        <>
          <circle cx="12" cy="12" r="10" {...TRAIT} />
          <path {...TRAIT} d="M7 12.5l3.2 3.2L17 9" strokeWidth={2.4} />
        </>
      )
    case 'croix':
      return (
        <>
          <circle cx="12" cy="12" r="10" {...TRAIT} />
          <path {...TRAIT} d="M8.5 8.5l7 7M15.5 8.5l-7 7" strokeWidth={2.4} />
        </>
      )
    case 'interdit':
      return (
        <>
          <circle cx="12" cy="12" r="10" {...TRAIT} strokeWidth={2.4} />
          <path {...TRAIT} d="M5 5l14 14" strokeWidth={2.4} />
        </>
      )
    case 'etoile':
      return <polygon fill="currentColor" points={ETOILE} />
    case 'demiEtoile':
      return (
        <>
          <polygon {...TRAIT} points={ETOILE} />
          <polygon fill="currentColor" points="12,2.5 12,17 6.1,20.4 7.5,13.8 2.5,9.3 9.1,8.6" />
        </>
      )
    case 'etoileVide':
      return <polygon {...TRAIT} points={ETOILE} />
    case 'visageContent':
      return <Visage bouche={<path {...TRAIT} d="M7.5 14.5q4.5 4.5 9 0" />} />
    case 'visageNeutre':
      return <Visage bouche={<path {...TRAIT} d="M8 15.5h8" />} />
    case 'visageTriste':
      return <Visage bouche={<path {...TRAIT} d="M7.5 17q4.5-4.5 9 0" />} />
    case 'visagePeur':
      return (
        <Visage
          bouche={
            <>
              <path {...TRAIT} d="M6.5 7.2l3-1.4M17.5 7.2l-3-1.4" />
              <ellipse cx="12" cy="16" rx="2.2" ry="2.8" {...TRAIT} />
            </>
          }
        />
      )
    case 'question':
      return <path fill="currentColor" d={QUESTION} />
  }
}

export function Symbole({ nom, className = '' }: { nom: NomSymbole; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      {dessin(nom)}
    </svg>
  )
}
