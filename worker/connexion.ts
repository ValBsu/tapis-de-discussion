// Connexion à la page /admin : e-mail + mot de passe, puis une session gardée dans un cookie.
// Les comptes se créent avec : npm run admin:compte -- ajouter prenom@exemple.fr

import type { Env } from './types'

const NOM_COOKIE = 'tapis_admin'
const DUREE_SESSION_JOURS = 30
/** Au-delà de ce nombre d'essais ratés pour un même e-mail en 15 minutes, on refuse. */
const ESSAIS_MAX = 10

/** Même calcul que scripts/compte-admin.mjs (PBKDF2-SHA256, 32 octets). */
export async function hacherMotDePasse(motDePasse: string, selHex: string, iterations: number): Promise<string> {
  const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode(motDePasse), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: depuisHex(selHex), iterations },
    cle,
    256,
  )
  return versHex(new Uint8Array(bits))
}

/** Compare sans laisser deviner la bonne valeur au temps de réponse. */
function egaux(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let difference = 0
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return difference === 0
}

export type ResultatConnexion = { ok: true; jeton: string } | { ok: false; raison: 'identifiants' | 'trop-d-essais' }

export async function connecter(env: Env, emailSaisi: string, motDePasse: string): Promise<ResultatConnexion> {
  const email = emailSaisi.trim().toLowerCase()
  const ilYa15Minutes = new Date(Date.now() - 15 * 60_000).toISOString()
  const essais = await env.DB.prepare('SELECT COUNT(*) AS n FROM essais_rates WHERE email = ? AND moment > ?')
    .bind(email, ilYa15Minutes)
    .first<{ n: number }>()
  if ((essais?.n ?? 0) >= ESSAIS_MAX) return { ok: false, raison: 'trop-d-essais' }

  const compte = await env.DB.prepare('SELECT hash, sel, iterations FROM comptes WHERE email = ?')
    .bind(email)
    .first<{ hash: string; sel: string; iterations: number }>()
  // Compte inconnu : on fait quand même le calcul, pour répondre en autant de temps.
  const calcule = await hacherMotDePasse(motDePasse, compte?.sel ?? '00'.repeat(16), compte?.iterations ?? 100_000)
  if (!compte || !egaux(calcule, compte.hash)) {
    await env.DB.batch([
      env.DB.prepare('INSERT INTO essais_rates (email, moment) VALUES (?, ?)').bind(email, new Date().toISOString()),
      env.DB.prepare('DELETE FROM essais_rates WHERE moment < ?').bind(new Date(Date.now() - 86_400_000).toISOString()),
    ])
    return { ok: false, raison: 'identifiants' }
  }

  const jeton = versHex(crypto.getRandomValues(new Uint8Array(32)))
  const expire = new Date(Date.now() + DUREE_SESSION_JOURS * 86_400_000).toISOString()
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessions (jeton_hash, email, expire_le) VALUES (?, ?, ?)').bind(
      await sha256(jeton),
      email,
      expire,
    ),
    env.DB.prepare('DELETE FROM sessions WHERE expire_le < ?').bind(new Date().toISOString()),
    env.DB.prepare('DELETE FROM essais_rates WHERE email = ?').bind(email),
  ])
  return { ok: true, jeton }
}

/** L'e-mail de la personne connectée, ou null. */
export async function sessionCourante(requete: Request, env: Env): Promise<string | null> {
  const jeton = lireCookie(requete)
  if (!jeton) return null
  const session = await env.DB.prepare(
    'SELECT s.email FROM sessions s JOIN comptes c ON c.email = s.email WHERE s.jeton_hash = ? AND s.expire_le > ?',
  )
    .bind(await sha256(jeton), new Date().toISOString())
    .first<{ email: string }>()
  return session?.email ?? null
}

export async function deconnecter(requete: Request, env: Env) {
  const jeton = lireCookie(requete)
  if (jeton) await env.DB.prepare('DELETE FROM sessions WHERE jeton_hash = ?').bind(await sha256(jeton)).run()
}

export function cookieSession(jeton: string): string {
  return `${NOM_COOKIE}=${jeton}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DUREE_SESSION_JOURS * 86_400}`
}

export const COOKIE_EFFACE = `${NOM_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`

/** Un formulaire envoyé depuis un autre site est refusé. */
export function memeOrigine(requete: Request): boolean {
  const origine = requete.headers.get('Origin')
  return !origine || origine === new URL(requete.url).origin
}

function lireCookie(requete: Request): string | null {
  const cookies = requete.headers.get('Cookie') ?? ''
  for (const morceau of cookies.split(';')) {
    const [nom, ...valeur] = morceau.trim().split('=')
    if (nom === NOM_COOKIE) {
      const jeton = valeur.join('=')
      return /^[0-9a-f]{64}$/.test(jeton) ? jeton : null
    }
  }
  return null
}

async function sha256(texte: string): Promise<string> {
  return versHex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte))))
}

function versHex(octets: Uint8Array): string {
  return Array.from(octets, (o) => o.toString(16).padStart(2, '0')).join('')
}

function depuisHex(hex: string): Uint8Array<ArrayBuffer> {
  const octets = new Uint8Array(hex.length / 2)
  for (let i = 0; i < octets.length; i++) octets[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return octets
}
