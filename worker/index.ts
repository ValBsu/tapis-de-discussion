// Serveur du site (Worker Cloudflare).
// - /api/evenement : reçoit les comptages anonymes envoyés par l'application ;
// - /admin : page des statistiques, avec le compte commun aux outils (Supabase de Recueil des attentes) ;
// - tout le reste : les fichiers de l'application (dossier dist).

import { EVENEMENTS } from '../src/commun/statistiques'
import { COOKIE_EFFACE, connecter, cookieSession, deconnecter, memeOrigine, sessionCourante } from './connexion'
import { PAGE_ADMIN } from './page-admin'
import { pageConnexion } from './page-connexion'
import type { Env } from './types'

const TYPES = new Set<string>(EVENEMENTS)

export default {
  async fetch(requete: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(requete.url)

    if (pathname === '/api/evenement') return enregistrer(requete, env)

    if (pathname === '/admin' || pathname.startsWith('/admin/')) return admin(requete, env, pathname)

    return env.ASSETS.fetch(requete)
  },
}

const SANS_CACHE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
const HTML = { 'Content-Type': 'text/html; charset=utf-8', ...SANS_CACHE }

const redirection = (vers: string, cookie?: string) =>
  new Response(null, { status: 303, headers: { Location: vers, ...SANS_CACHE, ...(cookie ? { 'Set-Cookie': cookie } : {}) } })

// ---------- Espace admin ----------

async function admin(requete: Request, env: Env, pathname: string): Promise<Response> {
  if (pathname === '/admin/connexion') {
    if (requete.method === 'POST') {
      if (!memeOrigine(requete)) return new Response('Refusé', { status: 403 })
      const formulaire = await requete.formData()
      const email = String(formulaire.get('email') ?? '')
      const resultat = await connecter(env, email, String(formulaire.get('mot_de_passe') ?? ''))
      if (resultat.ok) return redirection('/admin', cookieSession(resultat.jeton))
      const erreur = {
        identifiants: 'Adresse e-mail ou mot de passe incorrect.',
        'trop-d-essais': 'Trop d’essais ratés. Réessayez dans 15 minutes.',
        'sans-acces': 'Ce compte n’a pas accès à l’admin du tapis de discussion.',
        indisponible: 'La vérification du compte ne répond pas. Réessayez dans un instant.',
      }[resultat.raison]
      return new Response(pageConnexion({ email, erreur }), { status: 401, headers: HTML })
    }
    if (await sessionCourante(requete, env)) return redirection('/admin')
    return new Response(pageConnexion(), { headers: HTML })
  }

  if (pathname === '/admin/deconnexion') {
    if (requete.method !== 'POST' || !memeOrigine(requete)) return new Response(null, { status: 405 })
    await deconnecter(requete, env)
    return redirection('/admin/connexion', COOKIE_EFFACE)
  }

  const email = await sessionCourante(requete, env)
  if (!email) {
    const estUnePage = pathname === '/admin' || pathname === '/admin/'
    return estUnePage ? redirection('/admin/connexion') : new Response('Non connecté', { status: 401, headers: SANS_CACHE })
  }
  if (pathname === '/admin' || pathname === '/admin/') {
    return new Response(PAGE_ADMIN.replace('{{EMAIL}}', echapperHtml(email)), { headers: HTML })
  }
  if (pathname === '/admin/stats.json') return statistiques(requete, env)
  if (pathname === '/admin/export.csv') return exportCsv(env)
  return new Response('Introuvable', { status: 404, headers: SANS_CACHE })
}

function echapperHtml(texte: string): string {
  return texte.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)
}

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
