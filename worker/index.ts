// Serveur du site (Worker Cloudflare).
// - /api/evenement : reçoit les comptages anonymes envoyés par l'application ;
// - /admin : page des statistiques, protégée par mot de passe ;
// - tout le reste : les fichiers de l'application (dossier dist).

import { EVENEMENTS } from '../src/commun/statistiques'
import { PAGE_ADMIN } from './page-admin'

// Types minimaux de Cloudflare (évite une dépendance de plus).
interface D1Resultat<T> {
  results: T[]
}
interface D1Requete {
  bind(...valeurs: unknown[]): D1Requete
  run(): Promise<unknown>
  all<T>(): Promise<D1Resultat<T>>
}
interface D1 {
  prepare(sql: string): D1Requete
  batch(requetes: D1Requete[]): Promise<D1Resultat<unknown>[]>
}
interface Env {
  DB: D1
  ASSETS: { fetch(requete: Request): Promise<Response> }
  /** Mot de passe de /admin (secret Cloudflare : wrangler secret put ADMIN_MOT_DE_PASSE). */
  ADMIN_MOT_DE_PASSE?: string
}

const TYPES = new Set<string>(EVENEMENTS)
const UTILISATEUR_ADMIN = 'admin'

export default {
  async fetch(requete: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(requete.url)

    if (pathname === '/api/evenement') return enregistrer(requete, env)

    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      if (!(await autorise(requete, env))) {
        return new Response('Accès réservé.', {
          status: 401,
          headers: { 'WWW-Authenticate': 'Basic realm="Statistiques", charset="UTF-8"', ...SANS_CACHE },
        })
      }
      if (pathname === '/admin' || pathname === '/admin/') {
        return new Response(PAGE_ADMIN, { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SANS_CACHE } })
      }
      if (pathname === '/admin/stats.json') return statistiques(requete, env)
      if (pathname === '/admin/export.csv') return exportCsv(env)
      return new Response('Introuvable', { status: 404 })
    }

    return env.ASSETS.fetch(requete)
  },
}

const SANS_CACHE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }

// ---------- Réception des comptages ----------

async function enregistrer(requete: Request, env: Env): Promise<Response> {
  if (requete.method !== 'POST') return new Response(null, { status: 405 })
  const texte = await requete.text()
  if (texte.length > 500) return new Response(null, { status: 413 })
  let donnees: { type?: unknown; appareil?: unknown }
  try {
    donnees = JSON.parse(texte)
  } catch {
    return new Response(null, { status: 400 })
  }
  if (typeof donnees.type !== 'string' || !TYPES.has(donnees.type)) return new Response(null, { status: 400 })
  const appareil =
    typeof donnees.appareil === 'string' && /^[0-9a-f-]{36}$/i.test(donnees.appareil) ? donnees.appareil : null

  await env.DB.prepare('INSERT INTO evenements (jour, moment, type, appareil) VALUES (?, ?, ?, ?)')
    .bind(jourAParis(), new Date().toISOString(), donnees.type, appareil)
    .run()
  return new Response(null, { status: 204 })
}

// ---------- Mot de passe ----------

async function autorise(requete: Request, env: Env): Promise<boolean> {
  const attendu = env.ADMIN_MOT_DE_PASSE
  if (!attendu) return false // pas de mot de passe configuré : personne n'entre
  const entete = requete.headers.get('Authorization') ?? ''
  if (!entete.startsWith('Basic ')) return false
  let identifiants: string
  try {
    identifiants = new TextDecoder().decode(Uint8Array.from(atob(entete.slice(6)), (c) => c.charCodeAt(0)))
  } catch {
    return false
  }
  const separation = identifiants.indexOf(':')
  const utilisateur = identifiants.slice(0, separation)
  const motDePasse = identifiants.slice(separation + 1)
  return separation > 0 && utilisateur === UTILISATEUR_ADMIN && (await egauxEnTempsConstant(motDePasse, attendu))
}

/** Compare sans laisser deviner le mot de passe au temps de réponse. */
async function egauxEnTempsConstant(a: string, b: string): Promise<boolean> {
  const encodeur = new TextEncoder()
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', encodeur.encode(a)),
    crypto.subtle.digest('SHA-256', encodeur.encode(b)),
  ])
  const va = new Uint8Array(ha)
  const vb = new Uint8Array(hb)
  let difference = 0
  for (let i = 0; i < va.length; i++) difference |= (va[i] ?? 0) ^ (vb[i] ?? 0)
  return difference === 0
}

// ---------- Dates (heure de Paris) ----------

function jourAParis(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(date) // AAAA-MM-JJ
}

const versDate = (jour: string) => new Date(`${jour}T00:00:00Z`)
const versJour = (date: Date) => date.toISOString().slice(0, 10)

function decaler(jour: string, nbJours: number): string {
  const d = versDate(jour)
  d.setUTCDate(d.getUTCDate() + nbJours)
  return versJour(d)
}

function lundi(jour: string): string {
  const d = versDate(jour)
  return decaler(jour, -((d.getUTCDay() + 6) % 7))
}

type Echelle = 'jour' | 'semaine' | 'mois'

/** Les périodes affichées, de la plus ancienne à la plus récente (périodes vides comprises). */
function periodes(echelle: Echelle, aujourdHui: string): string[] {
  const liste: string[] = []
  if (echelle === 'jour') {
    for (let i = 29; i >= 0; i--) liste.push(decaler(aujourdHui, -i))
  } else if (echelle === 'semaine') {
    const debut = lundi(aujourdHui)
    for (let i = 11; i >= 0; i--) liste.push(decaler(debut, -7 * i))
  } else {
    const [annee, mois] = aujourdHui.split('-').map(Number) as [number, number]
    for (let i = 11; i >= 0; i--) {
      const d = new Date(Date.UTC(annee, mois - 1 - i, 1))
      liste.push(versJour(d).slice(0, 7))
    }
  }
  return liste
}

/** Expression SQL qui range un jour dans sa période. */
const SQL_PERIODE: Record<Echelle, string> = {
  jour: 'jour',
  semaine: "date(jour, '-' || ((CAST(strftime('%w', jour) AS INTEGER) + 6) % 7) || ' days')",
  mois: 'substr(jour, 1, 7)',
}

// ---------- Statistiques ----------

async function statistiques(requete: Request, env: Env): Promise<Response> {
  const demandee = new URL(requete.url).searchParams.get('echelle')
  const echelle: Echelle = demandee === 'semaine' || demandee === 'mois' ? demandee : 'jour'
  const aujourdHui = jourAParis()
  const liste = periodes(echelle, aujourdHui)
  const premiere = liste[0] ?? aujourdHui
  const depuis = echelle === 'mois' ? `${premiere}-01` : premiere
  const periode = SQL_PERIODE[echelle]

  const [parType, appareils, appareilsTotal, toutTemps] = await env.DB.batch([
    env.DB.prepare(
      `SELECT ${periode} AS periode, type, COUNT(*) AS n FROM evenements WHERE jour >= ? GROUP BY periode, type`,
    ).bind(depuis),
    env.DB.prepare(
      `SELECT ${periode} AS periode, COUNT(DISTINCT appareil) AS n FROM evenements WHERE jour >= ? GROUP BY periode`,
    ).bind(depuis),
    env.DB.prepare('SELECT COUNT(DISTINCT appareil) AS n FROM evenements WHERE jour >= ?').bind(depuis),
    env.DB.prepare('SELECT type, COUNT(*) AS n, MIN(jour) AS premier FROM evenements GROUP BY type'),
  ])

  const lignes = new Map(liste.map((cle) => [cle, { cle, appareils: 0, compteurs: {} as Record<string, number> }]))
  for (const r of (parType?.results ?? []) as { periode: string; type: string; n: number }[]) {
    const ligne = lignes.get(r.periode)
    if (ligne) ligne.compteurs[r.type] = r.n
  }
  for (const r of (appareils?.results ?? []) as { periode: string; n: number }[]) {
    const ligne = lignes.get(r.periode)
    if (ligne) ligne.appareils = r.n
  }
  const totalTemps = (toutTemps?.results ?? []) as { type: string; n: number; premier: string }[]

  return Response.json(
    {
      echelle,
      aujourdHui,
      periodes: [...lignes.values()],
      appareilsSurLaPeriode: ((appareilsTotal?.results ?? [])[0] as { n: number } | undefined)?.n ?? 0,
      depuisLeDebut: Object.fromEntries(totalTemps.map((r) => [r.type, r.n])),
      premierJour: totalTemps.map((r) => r.premier).sort()[0] ?? null,
    },
    { headers: SANS_CACHE },
  )
}

async function exportCsv(env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    'SELECT jour, type, COUNT(*) AS n, COUNT(DISTINCT appareil) AS appareils FROM evenements GROUP BY jour, type ORDER BY jour, type',
  ).all<{ jour: string; type: string; n: number; appareils: number }>()
  const csv = ['jour;action;nombre;appareils', ...results.map((r) => `${r.jour};${r.type};${r.n};${r.appareils}`)].join(
    '\r\n',
  )
  return new Response(`﻿${csv}\r\n`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="statistiques-tapis-${jourAParis()}.csv"`,
      ...SANS_CACHE,
    },
  })
}
