/**
 * Bouton « Boîte à outils » : affiché seulement quand l'outil a été ouvert
 * depuis le portail interne (lien avec ?boite-a-outils). Le souvenir dure le
 * temps de l'onglet (sessionStorage) ; un accès direct ne l'affiche jamais.
 */
export const TOOLBOX_URL = 'https://boite-a-outils.caa-pro.workers.dev/'
const PARAM = 'boite-a-outils'
const KEY = 'depuis-boite-a-outils'

let cached: boolean | undefined

export function cameFromToolbox(): boolean {
  if (cached !== undefined) return cached
  cached = false
  try {
    const url = new URL(window.location.href)
    if (url.searchParams.has(PARAM)) {
      window.sessionStorage.setItem(KEY, '1')
      url.searchParams.delete(PARAM)
      window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
    }
    cached = window.sessionStorage.getItem(KEY) === '1'
  } catch {
    /* stockage indisponible : pas de bouton */
  }
  return cached
}
