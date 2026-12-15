// Page /admin : statistiques d'utilisation par jour, semaine ou mois.
// Une seule page HTML autonome (pas de React) : elle lit /admin/stats.json.

export const PAGE_ADMIN = /* html */ `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Statistiques · Tapis de discussion</title>
<style>
  :root {
    --fond: #f6f6f4; --surface: #ffffff; --texte: #191919; --texte-2: #666666;
    --trait: #e4e4e0; --grille: #efefec; --serie: #257de0; --serie-active: #1b64be;
    color-scheme: light dark;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --fond: #111111; --surface: #191919; --texte: #efefef; --texte-2: #9c9c9c;
      --trait: #2e2e2e; --grille: #262626; --serie: #338ced; --serie-active: #6aabf1;
    }
  }
  * { box-sizing: border-box; }
  body { margin: 0; font: 16px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; background: var(--fond); color: var(--texte); }
  main { max-width: 1080px; margin: 0 auto; padding: 32px 20px 64px; }
  header { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 16px; margin-bottom: 24px; }
  h1 { margin: 0; font-size: 1.6rem; }
  .sous-titre { margin: 4px 0 0; color: var(--texte-2); }
  .filtres { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
  .segments { display: inline-flex; background: var(--surface); border: 1px solid var(--trait); border-radius: 10px; padding: 3px; }
  .segments button { border: 0; background: none; color: var(--texte); font: inherit; padding: 6px 14px; border-radius: 7px; cursor: pointer; }
  .segments button[aria-pressed="true"] { background: var(--texte); color: var(--surface); }
  select, .bouton { font: inherit; color: var(--texte); background: var(--surface); border: 1px solid var(--trait); border-radius: 10px; padding: 7px 12px; text-decoration: none; }
  .compte { display: flex; align-items: center; gap: 10px; margin: 0; color: var(--texte-2); font-size: .9rem; }
  .compte .bouton { cursor: pointer; }
  .tuiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 20px; }
  .tuile { background: var(--surface); border: 1px solid var(--trait); border-radius: 14px; padding: 14px 16px; }
  .tuile .valeur { font-size: 1.9rem; font-weight: 650; font-variant-numeric: tabular-nums; line-height: 1.1; }
  .tuile .libelle { color: var(--texte-2); font-size: .9rem; }
  .tuile .total { color: var(--texte-2); font-size: .8rem; margin-top: 4px; }
  .carte { background: var(--surface); border: 1px solid var(--trait); border-radius: 14px; padding: 18px 18px 12px; margin-bottom: 20px; }
  .carte h2 { margin: 0 0 14px; font-size: 1.05rem; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; align-items: center; }
  .graphique { position: relative; display: grid; grid-template-columns: 40px 1fr; height: 260px; }
  .axe-y { position: relative; font-size: .75rem; color: var(--texte-2); font-variant-numeric: tabular-nums; }
  .axe-y span { position: absolute; right: 8px; transform: translateY(50%); }
  .zone { position: relative; border-bottom: 1px solid var(--texte-2); }
  .ligne-grille { position: absolute; left: 0; right: 0; border-top: 1px solid var(--grille); }
  .barres { position: absolute; inset: 0; display: flex; align-items: end; gap: 2px; }
  .colonne { flex: 1; height: 100%; display: flex; align-items: end; justify-content: center; cursor: default; background: none; border: 0; padding: 0; outline-offset: 2px; }
  .colonne .barre { width: min(100%, 36px); background: var(--serie); border-radius: 4px 4px 0 0; min-height: 0; }
  .colonne:hover .barre, .colonne:focus-visible .barre, .colonne.active .barre { background: var(--serie-active); }
  .axe-x { display: flex; gap: 2px; margin-left: 40px; font-size: .72rem; color: var(--texte-2); margin-top: 6px; }
  .axe-x span { flex: 1; text-align: center; white-space: nowrap; overflow: hidden; }
  .infobulle { position: absolute; pointer-events: none; background: var(--texte); color: var(--surface); border-radius: 8px; padding: 6px 10px; font-size: .85rem; white-space: nowrap; transform: translate(-50%, -100%); margin-top: -8px; opacity: 0; transition: opacity .1s; z-index: 2; }
  .infobulle.visible { opacity: 1; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; font-size: .92rem; }
  th, td { padding: 7px 10px; text-align: right; border-bottom: 1px solid var(--grille); white-space: nowrap; }
  th:first-child, td:first-child { text-align: left; }
  thead th { color: var(--texte-2); font-weight: 600; font-size: .82rem; }
  tbody tr:hover { background: var(--grille); }
  .defile { overflow-x: auto; }
  .note { color: var(--texte-2); font-size: .85rem; margin-top: 18px; }
  .erreur { background: #fdecec; color: #8a1c1c; border-radius: 10px; padding: 12px 16px; }
</style>
</head>
<body>
<main>
  <header>
    <div>
      <h1>Statistiques d'utilisation</h1>
      <p class="sous-titre">Tapis de discussion · comptages anonymes</p>
    </div>
    <div class="filtres">
      <div class="segments" role="group" aria-label="Regrouper par">
        <button type="button" data-echelle="jour" aria-pressed="true">Jour</button>
        <button type="button" data-echelle="semaine" aria-pressed="false">Semaine</button>
        <button type="button" data-echelle="mois" aria-pressed="false">Mois</button>
      </div>
      <a class="bouton" href="/admin/export.csv">Exporter (CSV)</a>
      <form method="post" action="/admin/deconnexion" class="compte">
        <span title="Connecté">{{EMAIL}}</span>
        <button type="submit" class="bouton">Se déconnecter</button>
      </form>
    </div>
  </header>

  <div id="erreur"></div>
  <section class="tuiles" id="tuiles" aria-live="polite"></section>

  <section class="carte">
    <h2>
      <span id="titre-graphique">Évolution</span>
      <select id="mesure" aria-label="Chiffre affiché sur le graphique"></select>
    </h2>
    <div class="graphique">
      <div class="axe-y" id="axe-y"></div>
      <div class="zone" id="zone"><div class="barres" id="barres"></div></div>
      <div class="infobulle" id="infobulle" role="status"></div>
    </div>
    <div class="axe-x" id="axe-x"></div>
  </section>

  <section class="carte">
    <h2>Détail</h2>
    <div class="defile"><table id="tableau"></table></div>
  </section>

  <p class="note">
    Les comptages ne contiennent ni le contenu des tapis ni d'information sur les jeunes ou les éducateurs :
    seulement le type d'action et le jour. « Appareils » compte les iPad ou ordinateurs différents
    (un numéro tiré au hasard, gardé sur l'appareil). Heure de Paris.
  </p>
</main>

<script>
const MESURES = [
  ['seance_lancee', 'Séances lancées'],
  ['seance_terminee', 'Séances terminées'],
  ['tapis_cree', 'Tapis créés'],
  ['tapis_modifie', 'Tapis modifiés'],
  ['seance_reprise', 'Séances reprises'],
  ['pdf_telecharge', 'PDF téléchargés'],
  ['ouverture', "Ouvertures de l'application"],
  ['appareils', 'Appareils différents'],
];
const TUILES = ['seance_lancee', 'seance_terminee', 'tapis_cree', 'pdf_telecharge', 'ouverture', 'appareils'];
const LIBELLE = Object.fromEntries(MESURES);
const PERIODE_TEXTE = { jour: '30 derniers jours', semaine: '12 dernières semaines', mois: '12 derniers mois' };
const nombre = new Intl.NumberFormat('fr-FR');
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

let echelle = 'jour';
let mesure = 'seance_lancee';
let donnees = null;

const $ = (id) => document.getElementById(id);
const echapper = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const valeur = (p, m) => (m === 'appareils' ? p.appareils : p.compteurs[m] || 0);

function libellePeriode(cle, court) {
  if (echelle === 'mois') {
    const [a, m] = cle.split('-').map(Number);
    return court ? MOIS[m - 1] : MOIS[m - 1] + ' ' + a;
  }
  const d = new Date(cle + 'T00:00:00Z');
  const jm = d.getUTCDate() + ' ' + MOIS[d.getUTCMonth()];
  if (echelle === 'semaine') return court ? jm : 'Semaine du ' + jm + ' ' + d.getUTCFullYear();
  return court ? String(d.getUTCDate()) : JOURS[d.getUTCDay()] + ' ' + jm + ' ' + d.getUTCFullYear();
}

$('mesure').innerHTML = MESURES.map(([cle, lib]) => '<option value="' + cle + '">' + lib + '</option>').join('');
$('mesure').addEventListener('change', (e) => { mesure = e.target.value; dessinerGraphique(); });
document.querySelectorAll('[data-echelle]').forEach((b) =>
  b.addEventListener('click', () => {
    echelle = b.dataset.echelle;
    document.querySelectorAll('[data-echelle]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    charger();
  }),
);

async function charger() {
  try {
    const r = await fetch(location.origin + '/admin/stats.json?echelle=' + echelle, { cache: 'no-store' });
    if (r.status === 401) { location.href = '/admin/connexion'; return; }
    if (!r.ok) throw new Error('Erreur ' + r.status);
    donnees = await r.json();
    $('erreur').innerHTML = '';
    dessiner();
  } catch (e) {
    $('erreur').innerHTML = '<p class="erreur">Impossible de charger les statistiques (' + echapper(e.message) + ').</p>';
  }
}

function dessiner() {
  const total = (m) => donnees.periodes.reduce((s, p) => s + valeur(p, m), 0);
  $('tuiles').innerHTML = TUILES.map((m) => {
    const v = m === 'appareils' ? donnees.appareilsSurLaPeriode : total(m);
    const depuis = m === 'appareils' ? '' : '<div class="total">' + nombre.format(donnees.depuisLeDebut[m] || 0) + ' depuis le début</div>';
    return '<div class="tuile"><div class="valeur">' + nombre.format(v) + '</div><div class="libelle">' + LIBELLE[m] + '</div>' + depuis + '</div>';
  }).join('');

  const colonnes = MESURES.map(([m, lib]) => [m, lib]);
  const lignes = donnees.periodes.slice().reverse();
  $('tableau').innerHTML =
    '<thead><tr><th>' + { jour: 'Jour', semaine: 'Semaine', mois: 'Mois' }[echelle] + '</th>' +
    colonnes.map(([, lib]) => '<th>' + lib + '</th>').join('') + '</tr></thead><tbody>' +
    lignes.map((p) => '<tr><td>' + libellePeriode(p.cle, false) + '</td>' +
      colonnes.map(([m]) => '<td>' + nombre.format(valeur(p, m)) + '</td>').join('') + '</tr>').join('') +
    '</tbody>';
  dessinerGraphique();
}

function arrondiHaut(max) {
  if (max <= 4) return 4;
  const puissance = Math.pow(10, Math.floor(Math.log10(max)));
  for (const pas of [1, 2, 2.5, 5, 10]) if (pas * puissance >= max) return pas * puissance;
  return 10 * puissance;
}

function dessinerGraphique() {
  if (!donnees) return;
  const periodes = donnees.periodes;
  const max = arrondiHaut(Math.max(0, ...periodes.map((p) => valeur(p, mesure))));
  $('titre-graphique').textContent = LIBELLE[mesure] + ' · ' + PERIODE_TEXTE[echelle];

  const graduations = [0, max / 4, max / 2, (3 * max) / 4, max];
  $('axe-y').innerHTML = graduations.map((g) => '<span style="bottom:' + (g / max) * 100 + '%">' + nombre.format(Math.round(g * 10) / 10) + '</span>').join('');
  $('zone').querySelectorAll('.ligne-grille').forEach((l) => l.remove());
  graduations.slice(1).forEach((g) => {
    const l = document.createElement('div');
    l.className = 'ligne-grille';
    l.style.bottom = (g / max) * 100 + '%';
    $('zone').prepend(l);
  });

  $('barres').innerHTML = periodes.map((p, i) => {
    const v = valeur(p, mesure);
    return '<button type="button" class="colonne" data-i="' + i + '" aria-label="' + libellePeriode(p.cle, false) + ' : ' + v + '">' +
      '<span class="barre" style="height:' + (v / max) * 100 + '%"></span></button>';
  }).join('');

  const pas = echelle === 'jour' ? 5 : 1;
  $('axe-x').innerHTML = periodes.map((p, i) =>
    '<span>' + ((periodes.length - 1 - i) % pas === 0 ? libellePeriode(p.cle, true) : '') + '</span>').join('');

  const bulle = $('infobulle');
  const montrer = (col) => {
    const p = periodes[Number(col.dataset.i)];
    $('barres').querySelectorAll('.active').forEach((c) => c.classList.remove('active'));
    col.classList.add('active');
    bulle.innerHTML = '<strong>' + nombre.format(valeur(p, mesure)) + '</strong> · ' + libellePeriode(p.cle, false);
    const zone = $('zone').getBoundingClientRect();
    const graph = bulle.parentElement.getBoundingClientRect();
    const c = col.getBoundingClientRect();
    const barre = col.firstElementChild.getBoundingClientRect();
    const x = Math.min(Math.max(c.left + c.width / 2 - graph.left, 70), graph.width - 70);
    bulle.style.left = x + 'px';
    bulle.style.top = Math.min(barre.top, zone.bottom - 4) - graph.top + 'px';
    bulle.classList.add('visible');
  };
  const cacher = () => {
    bulle.classList.remove('visible');
    $('barres').querySelectorAll('.active').forEach((c) => c.classList.remove('active'));
  };
  $('barres').querySelectorAll('.colonne').forEach((col) => {
    col.addEventListener('pointerenter', () => montrer(col));
    col.addEventListener('pointerdown', () => montrer(col));
    col.addEventListener('focus', () => montrer(col));
    col.addEventListener('blur', cacher);
  });
  $('barres').onpointerleave = cacher;
}

charger();
</script>
</body>
</html>
`
