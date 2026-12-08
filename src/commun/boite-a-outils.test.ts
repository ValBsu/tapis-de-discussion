import { afterEach, describe, expect, it, vi } from 'vitest'

// Les tests tournent sans navigateur : on simule l'adresse, l'historique et le stockage.
function simulerNavigateur(adresse: string, stockage = new Map<string, string>(), stockageCasse = false) {
  const location = { href: adresse }
  vi.stubGlobal('location', location)
  vi.stubGlobal('history', {
    state: null,
    replaceState: vi.fn((_etat: unknown, _titre: string, url: string) => {
      location.href = new URL(url, location.href).href
    }),
  })
  vi.stubGlobal('localStorage', {
    getItem: (cle: string) => stockage.get(cle) ?? null,
    setItem: (cle: string, valeur: string) => {
      if (stockageCasse) throw new Error('stockage plein')
      stockage.set(cle, valeur)
    },
  })
  return { location, stockage }
}

// Le module garde le résultat en mémoire : on le recharge pour chaque cas.
const charger = async () => { vi.resetModules(); return import('./boite-a-outils') }

describe('bouton de retour à la boîte à outils', () => {
  afterEach(() => { vi.unstubAllGlobals() })

  it('reste caché pour un accès direct (pro extérieur)', async () => {
    simulerNavigateur('https://tapis-de-discussion.caa-pro.workers.dev/')
    expect((await charger()).cameFromToolbox()).toBe(false)
  })

  it('s’affiche à l’ouverture depuis le portail et retire le marqueur de l’adresse', async () => {
    const { location } = simulerNavigateur('https://tapis-de-discussion.caa-pro.workers.dev/?boite-a-outils&x=1#a')
    expect((await charger()).cameFromToolbox()).toBe(true)
    expect(location.href).toBe('https://tapis-de-discussion.caa-pro.workers.dev/?x=1#a')
  })

  it('reste affiché ensuite sur le même appareil, même sans repasser par le portail', async () => {
    const { stockage } = simulerNavigateur('https://tapis-de-discussion.caa-pro.workers.dev/?boite-a-outils')
    ;(await charger()).cameFromToolbox()
    simulerNavigateur('https://tapis-de-discussion.caa-pro.workers.dev/', stockage)
    expect((await charger()).cameFromToolbox()).toBe(true)
  })

  it('ne bloque pas l’outil si le stockage du navigateur est indisponible', async () => {
    simulerNavigateur('https://tapis-de-discussion.caa-pro.workers.dev/?boite-a-outils', new Map(), true)
    expect((await charger()).cameFromToolbox()).toBe(false)
  })

  it('renvoie vers le portail de la boîte à outils', async () => {
    expect((await charger()).TOOLBOX_URL).toBe('https://boite-a-outils.caa-pro.workers.dev/')
  })
})
