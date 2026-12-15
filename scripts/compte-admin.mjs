// Gérer les comptes de la page /admin.
//
//   npm run admin:compte -- ajouter prenom@exemple.fr     crée le compte (ou change son mot de passe)
//   npm run admin:compte -- supprimer prenom@exemple.fr   supprime le compte
//   npm run admin:compte -- liste                         affiche les comptes
//
// Un mot de passe est tiré au hasard et affiché une seule fois.
// Pour choisir le vôtre : MOT_DE_PASSE='…' npm run admin:compte -- ajouter …
// Ajouter --local pour la base de test (npx wrangler dev) au lieu de la base en ligne.

import { execFileSync } from 'node:child_process'
import { pbkdf2Sync, randomBytes, randomInt } from 'node:crypto'

const ITERATIONS = 100_000 // maximum accepté par Cloudflare pour PBKDF2
const BASE = 'tapis-statistiques'

const args = process.argv.slice(2)
const cible = args.includes('--local') ? '--local' : '--remote'
const [action, emailBrut] = args.filter((a) => a !== '--local')
const email = (emailBrut ?? '').trim().toLowerCase()

function sql(commande) {
  return execFileSync('npx', ['--yes', 'wrangler@4', 'd1', 'execute', BASE, cible, '--json', '--command', commande], {
    encoding: 'utf8',
    env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
}

function verifierEmail() {
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) {
    console.error(`Adresse e-mail invalide : « ${emailBrut ?? ''} »`)
    process.exit(1)
  }
}

/** Mot de passe facile à recopier : 3 groupes de 6 caractères sans lettres ambiguës. */
function motDePasseAuHasard() {
  const lettres = 'abcdefghjkmnpqrstuvwxyz23456789'
  const groupe = () => Array.from({ length: 6 }, () => lettres[randomInt(lettres.length)]).join('')
  return `${groupe()}-${groupe()}-${groupe()}`
}

if (action === 'ajouter') {
  verifierEmail()
  const motDePasse = process.env.MOT_DE_PASSE || motDePasseAuHasard()
  if (motDePasse.length < 10) {
    console.error('Le mot de passe doit faire au moins 10 caractères.')
    process.exit(1)
  }
  const sel = randomBytes(16)
  const hash = pbkdf2Sync(motDePasse, sel, ITERATIONS, 32, 'sha256').toString('hex')
  sql(
    `INSERT INTO comptes (email, hash, sel, iterations, cree_le) VALUES ('${email}', '${hash}', '${sel.toString('hex')}', ${ITERATIONS}, datetime('now'))
     ON CONFLICT (email) DO UPDATE SET hash = excluded.hash, sel = excluded.sel, iterations = excluded.iterations;
     DELETE FROM sessions WHERE email = '${email}';`,
  )
  console.log(`\nCompte prêt (${cible === '--local' ? 'base de test' : 'en ligne'}).`)
  console.log(`  E-mail       : ${email}`)
  if (!process.env.MOT_DE_PASSE) console.log(`  Mot de passe : ${motDePasse}`)
  console.log('')
} else if (action === 'supprimer') {
  verifierEmail()
  sql(`DELETE FROM sessions WHERE email = '${email}'; DELETE FROM comptes WHERE email = '${email}';`)
  console.log(`Compte supprimé : ${email}`)
} else if (action === 'liste') {
  const resultat = JSON.parse(sql('SELECT email, cree_le FROM comptes ORDER BY email'))
  const comptes = resultat[0]?.results ?? []
  if (comptes.length === 0) console.log('Aucun compte.')
  for (const c of comptes) console.log(`${c.email}  (créé le ${c.cree_le})`)
} else {
  console.log('Usage : npm run admin:compte -- ajouter|supprimer|liste [e-mail] [--local]')
  process.exit(1)
}
