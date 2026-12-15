// Qui a accès à la page /admin du tapis de discussion ?
//
// La connexion se fait avec le compte commun à tous les outils (Supabase de Recueil des attentes) :
// même e-mail, même mot de passe partout. Ici on choisit seulement QUELLES adresses entrent.
//
//   npm run admin:acces -- autoriser prenom@exemple.fr
//   npm run admin:acces -- retirer prenom@exemple.fr
//   npm run admin:acces -- liste
//
// Ajouter --local pour la base de test (npx wrangler dev) au lieu de la base en ligne.
// La personne doit aussi avoir un compte dans Recueil des attentes (c'est là qu'on le crée).

import { execFileSync } from 'node:child_process'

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

if (action === 'autoriser') {
  verifierEmail()
  sql(`INSERT INTO acces (email, ajoute_le) VALUES ('${email}', datetime('now')) ON CONFLICT (email) DO NOTHING;`)
  console.log(`Accès donné à ${email} (${cible === '--local' ? 'base de test' : 'en ligne'}).`)
} else if (action === 'retirer') {
  verifierEmail()
  sql(`DELETE FROM sessions WHERE email = '${email}'; DELETE FROM acces WHERE email = '${email}';`)
  console.log(`Accès retiré : ${email}`)
} else if (action === 'liste') {
  const resultat = JSON.parse(sql('SELECT email, ajoute_le FROM acces ORDER BY email'))
  const lignes = resultat[0]?.results ?? []
  if (lignes.length === 0) console.log('Personne n’a accès.')
  for (const l of lignes) console.log(`${l.email}  (depuis le ${l.ajoute_le})`)
} else {
  console.log('Usage : npm run admin:acces -- autoriser|retirer|liste [e-mail] [--local]')
  process.exit(1)
}
