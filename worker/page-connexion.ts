// Page de connexion à /admin.

const echapper = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)

export function pageConnexion(options: { email?: string; erreur?: string } = {}): string {
  const email = echapper(options.email ?? '')
  const erreur = options.erreur ? `<p class="erreur" role="alert">${echapper(options.erreur)}</p>` : ''
  return /* html */ `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#103b32">
<title>Connexion · Tapis de discussion</title>
<style>
  :root { --vert: #1b7a3a; --vert-fonce: #103b32; --encre: #1e2d28; --fond: #f5f4ee; --carte: #fff; --bord: #d5ddd7; --doux: #65736c; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 20px;
    font: 17px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; background: var(--fond); color: var(--encre); }
  form { width: min(420px, 100%); background: var(--carte); border: 1px solid var(--bord); border-radius: 18px;
    padding: 32px 28px; box-shadow: 0 5px 16px rgb(20 49 39 / .1); }
  h1 { margin: 0 0 4px; font-size: 1.5rem; color: var(--vert-fonce); }
  .sous-titre { margin: 0 0 12px; color: var(--doux); }
  .aide { margin: 0 0 20px; padding: 10px 14px; border-radius: 10px; background: #e4efe8; color: var(--vert-fonce); font-size: .92rem; }
  label { display: block; font-weight: 600; margin: 16px 0 6px; }
  input { width: 100%; font: inherit; padding: 12px 14px; border: 1px solid var(--bord); border-radius: 12px; background: #fff; color: inherit; }
  input:focus { outline: 3px solid rgb(27 122 58 / .25); border-color: var(--vert); }
  button { width: 100%; margin-top: 24px; min-height: 52px; font: inherit; font-weight: 650; color: #fff;
    background: var(--vert); border: 0; border-radius: 12px; cursor: pointer; }
  button:hover { background: var(--vert-fonce); }
  .erreur { margin: 0 0 8px; padding: 10px 14px; border-radius: 10px; background: #fbe5e3; color: #8a1c17; }
  .retour { display: block; margin-top: 18px; text-align: center; color: var(--doux); font-size: .9rem; }
</style>
</head>
<body>
<form method="post" action="/admin/connexion">
  <h1>Espace admin</h1>
  <p class="sous-titre">Tapis de discussion · statistiques d'utilisation</p>
  <p class="aide">Même compte et même mot de passe que pour Recueil des attentes.</p>
  ${erreur}
  <label for="email">Adresse e-mail</label>
  <input id="email" name="email" type="email" autocomplete="username" required autofocus value="${email}">
  <label for="mot-de-passe">Mot de passe</label>
  <input id="mot-de-passe" name="mot_de_passe" type="password" autocomplete="current-password" required>
  <button type="submit">Se connecter</button>
  <a class="retour" href="https://recueil-des-attentes.caa-pro.workers.dev/admin.html">Mot de passe oublié ? Le changer dans Recueil des attentes</a>
  <a class="retour" href="/">← Retour au tapis de discussion</a>
</form>
</body>
</html>
`
}
