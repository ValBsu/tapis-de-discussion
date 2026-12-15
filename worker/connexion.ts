// Connexion à la page /admin avec le COMPTE COMMUN à tous les outils de la boîte à outils :
// l'e-mail et le mot de passe sont vérifiés par le Supabase de Recueil des attentes
// (même compte, même mot de passe partout ; « mot de passe oublié » se fait dans Recueil).
// Ensuite, seules les adresses de la table « acces » entrent :
//   npm run admin:acces -- autoriser prenom@exemple.fr

import type { Env } from './types'

const NOM_COOKIE = 'tapis_admin'
const DUREE_SESSION_JOURS = 14
/** Au-delà de ce nombre d'essais ratés pour un même e-mail en 15 minutes, on refuse. */
const ESSAIS_MAX = 10

export type ResultatConnexion =
  | { ok: true; jeton: string }
  | { ok: false; raison: 'identifiants' | 'trop-d-essais' | 'sans-acces' | 'indisponible' }

/** Demande au Supabase commun si l'e-mail et le mot de passe sont bons. */
async function verifierAupresDeSupabase(
  env: Env,
  email: string,
  motDePasse: string,
): Promise<'ok' | 'identifiants' | 'trop-d-essais' | 'indisponible'> {
  let reponse: Response
  try {
    reponse = await fetch(`${env.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: motDePasse }),
    })
  } catch {
    return 'indisponible'
  }
  if (reponse.ok) {
    // On n'a besoin que de la réponse « oui » : la session Supabase n'est pas gardée.
    const donnees = (await reponse.json().catch(() => null)) as { user?: { email?: string } } | null
    return donnees?.user?.email?.toLowerCase() === email ? 'ok' : 'identifiants'
  }
  if (reponse.status === 429) return 'trop-d-essais'
  if (reponse.status === 400 || reponse.status === 401 || reponse.status === 422) return 'identifiants'
  return 'indisponible'
}

export async function connecter(env: Env, emailSaisi: string, motDePasse: string): Promise<ResultatConnexion> {
  const email = emailSaisi.trim().toLowerCase()
  const ilYa15Minutes = new Date(Date.now() - 15 * 60_000).toISOString()
  const essais = await env.DB.prepare('SELECT COUNT(*) AS n FROM essais_rates WHERE email = ? AND moment > ?')
    .bind(email, ilYa15Minutes)
    .first<{ n: number }>()
  if ((essais?.n ?? 0) >= ESSAIS_MAX) return { ok: false, raison: 'trop-d-essais' }

  const verification = await verifierAupresDeSupabase(env, email, motDePasse)
  if (verification !== 'ok') {
    if (verification === 'identifiants') {
      await env.DB.batch([
        env.DB.prepare('INSERT INTO essais_rates (email, moment) VALUES (?, ?)').bind(email, new Date().toISOString()),
        env.DB.prepare('DELETE FROM essais_rates WHERE moment < ?').bind(new Date(Date.now() - 86_400_000).toISOString()),
      ])
    }
    return { ok: false, raison: verification }
  }

  const autorise = await env.DB.prepare('SELECT 1 AS oui FROM acces WHERE email = ?').bind(email).first()
  if (!autorise) return { ok: false, raison: 'sans-acces' }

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
    'SELECT s.email FROM sessions s JOIN acces a ON a.email = s.email WHERE s.jeton_hash = ? AND s.expire_le > ?',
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
