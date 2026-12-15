// Statistiques d'utilisation : comptages anonymes envoyés au serveur (page /admin).
// Rien sur le contenu des tapis ni sur les jeunes : seulement « telle action a eu lieu tel jour ».

export const EVENEMENTS = [
  'ouverture', // l'application est ouverte
  'tapis_cree', // un nouveau tapis est créé et lancé
  'tapis_modifie', // un tapis existant est modifié puis relancé
  'seance_lancee', // une séance commence (nouveau tapis, modifié ou « Rejouer »)
  'seance_reprise', // une séance effacée par erreur est reprise
  'seance_terminee', // le jeune a tout rangé et tout barré
  'pdf_telecharge', // le PDF du tapis est téléchargé
] as const

export type Evenement = (typeof EVENEMENTS)[number]

const CLE_APPAREIL = 'stats-appareil'

/**
 * Numéro tiré au hasard et gardé sur l'appareil, pour compter les appareils différents.
 * Il ne permet pas de savoir qui utilise l'application.
 */
function numeroAppareil(): string | undefined {
  try {
    let numero = localStorage.getItem(CLE_APPAREIL)
    if (!numero) {
      numero = crypto.randomUUID()
      localStorage.setItem(CLE_APPAREIL, numero)
    }
    return numero
  } catch {
    return undefined
  }
}

/** Compte une action. Ne bloque jamais l'application : en cas d'échec (hors ligne…), tant pis. */
export function compter(type: Evenement) {
  // En développement (npm run dev) et dans les tests : on ne fausse pas les chiffres.
  if (import.meta.env.DEV || typeof navigator === 'undefined') return
  try {
    const corps = JSON.stringify({ type, appareil: numeroAppareil() })
    if (navigator.sendBeacon?.('/api/evenement', corps)) return
    void fetch('/api/evenement', { method: 'POST', body: corps, keepalive: true }).catch(() => {})
  } catch {
    // rien : une statistique perdue n'est pas grave
  }
}

/**
 * Cloudflare Web Analytics : visites et pages vues, sans cookie (tableau de bord Cloudflare).
 * Le jeton se trouve dans .env.production (VITE_CF_WEB_ANALYTICS_TOKEN). S'il est vide, rien n'est chargé.
 */
export function activerWebAnalytics() {
  const jeton: string | undefined = import.meta.env.VITE_CF_WEB_ANALYTICS_TOKEN
  if (import.meta.env.DEV || !jeton || typeof document === 'undefined') return
  const script = document.createElement('script')
  script.defer = true
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js'
  script.dataset.cfBeacon = JSON.stringify({ token: jeton })
  document.head.append(script)
}
