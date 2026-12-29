/**
 * Tests E2E — GDIN
 * Lance le dashboard dans un vrai navigateur et vérifie les comportements UI.
 * Ces tests couvrent ce que gdin-pure.test.js ne peut PAS tester :
 * navigation, affichage après import, redirections, KPIs visibles.
 *
 * Lancer : npx playwright test tests-e2e.spec.js
 */

const { test, expect } = require('@playwright/test');
const path = require('path');

// La CI vérifie file:// ; un environnement qui interdit ce protocole peut
// servir les mêmes fichiers localement sans modifier les règles du navigateur.
const PAGE_URL = process.env.GDIN_TEST_URL || `file://${path.resolve(__dirname, 'index.html')}`;
const APP_ORIGIN = PAGE_URL.startsWith('file://') ? null : new URL(PAGE_URL).origin;

// Données fictives utilisées pour produire de vrais exports source XLSX.
const TEST_RECORDS = [
  { date_demande:'2025-03-10', date_action:'2025-03-12', conum:'Dupont Jean',
    cms:'CMS Agen', lieu_raw:'CMS Agen', commune:'Agen', themas:['Numérique de base'],
    type_action:['Accompagnement'], orienteur:'CAF', motif:'aide tablette',
    benef_connu:false, urgence:false, etat:'Réalisée',
    date_planifiee:'2025-03-10', date_realisation:'2025-03-12', id_demande:'001' },
  { date_demande:'2025-04-05', date_action:'2025-04-07', conum:'Martin Lucie',
    cms:'CMS Marmande', lieu_raw:'CMS Marmande', commune:'Marmande', themas:['Santé'],
    type_action:['Accompagnement'], orienteur:'Mairie', motif:'aide smartphone',
    benef_connu:true, urgence:false, etat:'Réalisée',
    date_planifiee:'2025-04-05', date_realisation:'2025-04-07', id_demande:'002' },
  { date_demande:'2025-05-20', date_action:null, conum:'Dupont Jean',
    cms:'CMS Agen', lieu_raw:'CMS Agen', commune:'Agen', themas:['Emploi'],
    type_action:['Prise de contact'], orienteur:'Pôle Emploi', motif:'orientation',
    benef_connu:false, urgence:true, etat:'En attente',
    date_planifiee:null, date_realisation:null, id_demande:'003' },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Efface localStorage/IDB avant chaque test pour garantir l'isolation */
async function clearStorage(page) {
  await page.evaluate(() => new Promise((resolve) => {
    try { localStorage.clear(); } catch (_) {}
    try { sessionStorage.clear(); } catch (_) {}
    try {
      const req = indexedDB.deleteDatabase('gdin_idb_v1');
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    } catch (_) { resolve(); }
  }));
}

/** Charge la page, efface l'état persisté, attend que le boot async soit terminé */
async function loadFresh(page) {
  await page.goto(PAGE_URL);
  await page.waitForFunction(() => typeof window.switchTab === 'function', { timeout: 15000 });
  await clearStorage(page);
  await page.reload();
  await page.waitForFunction(() => typeof window.switchTab === 'function', { timeout: 15000 });
  // Attendre que le boot async (initData → updateSourceBadge → renderGlobal) soit terminé.
  // updateSourceBadge(false,null) est appelé après initData et met banner.style.display='block'.
  // C'est le signal le plus fiable que le boot est complet, y compris renderGlobal().
  await page.waitForFunction(() => {
    const banner = document.getElementById('import-banner');
    return banner && banner.style.display === 'block';
  }, { timeout: 15000 });
}

/** Clique sur le bouton de la landing overlay pour entrer dans le dashboard */
async function dismissLanding(page) {
  const btn = page.locator('.lo-btn');
  await btn.waitFor({ state: 'visible', timeout: 8000 });
  await btn.click();
  await page.waitForSelector('#landing-overlay', { state: 'hidden', timeout: 5000 });
}

/** Construit un fichier source avec SheetJS et suit le vrai parcours d'import. */
async function importerRecords(page, records = TEST_RECORDS, filename = 'test_gdin.xlsx', lastModified = undefined) {
  const avant = await page.evaluate(({ records, filename, lastModified }) => {
    const revision = _derniereRev;
    const entetes = ['N° Demande', 'Date demande', 'Date action', 'Type Action', 'Lieu / CMS',
      'Commune', 'Conseiller numérique', 'Thématique(s)', 'Référent', 'Structure orienteur',
      "Libellé de l'état de l'action", "Date planifiée de l'action", "Date de réalisation de l'action",
      'Bénéficiaire connu', 'Urgence', 'Motif', 'Nom bénéficiaire', 'Téléphone bénéficiaire',
      'Email bénéficiaire', 'Observation'];
    const lignes = records.map(r => [
      r.id_demande || '', r.date_demande || '', r.date_action || '', (r.type_action || []).join(';'),
      r.lieu_raw || r.cms || '', r.commune || '', r.conum || '', (r.themas || []).join('/'),
      r.orienteur || '', r.structure || '', r.etat || '', r.date_planifiee || '', r.date_realisation || '',
      r.benef_connu ? 'Oui' : 'Non', r.urgence ? 'Oui' : 'Non', r.motif || '',
      r.nom_beneficiaire || '', r.telephone || '', r.email || '', r.observation || '',
    ]);
    const classeur = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(classeur, XLSX.utils.aoa_to_sheet([entetes, ...lignes]), 'GDIN');
    const contenu = XLSX.write(classeur, { bookType: 'xlsx', type: 'array' });
    handleAutoImport(new File([contenu], filename,
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ...(lastModified ? { lastModified } : {}) }));
    return revision;
  }, { records, filename, lastModified });
  await page.waitForFunction(({ filename, avant }) => dataSource === 'imported' &&
    importMeta.filename === filename && _derniereRev > avant && pendingData === null &&
    document.getElementById('cs-label').textContent.includes('Fusion réussie'),
  { filename, avant }, { timeout: 15000 });
  await page.evaluate(async () => { await _storageQueue; });
}

// ── Tests ─────────────────────────────────────────────────────────────────────

test.describe('Landing overlay', () => {

  test('affiche l\'overlay au premier chargement', async ({ page }) => {
    await loadFresh(page);
    await expect(page.locator('#landing-overlay')).toBeVisible();
  });

  test('disparaît quand on clique "Accéder au tableau de bord"', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    await expect(page.locator('#landing-overlay')).toBeHidden();
  });

});

test.describe('Navigation sidebar', () => {

  test.beforeEach(async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
  });

  test('Vue globale est le panel actif par défaut', async ({ page }) => {
    await expect(page.locator('#panel-global')).toHaveClass(/active/);
  });

  test('clic Évolution → panel-evolution actif', async ({ page }) => {
    await page.locator('.sb-item[onclick*="evolution"]').click();
    await expect(page.locator('#panel-evolution')).toHaveClass(/active/);
    await expect(page.locator('#panel-global')).not.toHaveClass(/active/);
  });

  test('clic Par CMS → panel-par-cms actif', async ({ page }) => {
    await page.locator('.sb-item[onclick*="par-cms"]').click();
    await expect(page.locator('#panel-par-cms')).toHaveClass(/active/);
  });

  test('clic Import données → panel-import actif', async ({ page }) => {
    await page.locator('.sb-item[onclick*="import"]').click();
    await expect(page.locator('#panel-import')).toHaveClass(/active/);
  });

  test('item actif de la sidebar se met à jour', async ({ page }) => {
    const evolBtn = page.locator('.sb-item[onclick*="evolution"]');
    await evolBtn.click();
    await expect(evolBtn).toHaveClass(/active/);
    // Le bouton global ne doit plus être actif
    await expect(page.locator('.sb-item[onclick*="global"]')).not.toHaveClass(/active/);
  });

});

test.describe('Données intégrées (sans import)', () => {

  test.beforeEach(async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
  });

  test('les KPIs affichent des valeurs non vides', async ({ page }) => {
    // Au moins un KPI-value doit avoir un contenu non vide
    const kpiValues = page.locator('#kpi-global .kpi-value');
    const count = await kpiValues.count();
    expect(count).toBeGreaterThan(0);
    const firstText = await kpiValues.first().textContent();
    expect(firstText?.trim()).not.toBe('');
  });

  test('le FAB "Importer mes données" est visible', async ({ page }) => {
    await expect(page.locator('#fab-import')).toBeVisible();
  });

  test('la bannière données démo est visible dans Vue globale', async ({ page }) => {
    await expect(page.locator('#import-banner')).toBeVisible();
  });

  test('badge source indique "données intégrées"', async ({ page }) => {
    const badge = page.locator('#data-source-badge');
    await expect(badge).toContainText('données intégrées');
  });

});

test.describe('Import XLSX → comportement post-import', () => {

  test.beforeEach(async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
  });

  /**
   * C'est le test qui aurait détecté le bug corrigé aujourd'hui :
   * après import, l'app doit naviguer vers Vue globale.
   */
  test('après import XLSX → redirection automatique vers Vue globale', async ({ page }) => {
    // Naviguer vers le panel import
    await page.locator('.sb-item[onclick*="import"]').click();
    await expect(page.locator('#panel-import')).toHaveClass(/active/);

    // Importer un véritable fichier source XLSX.
    await importerRecords(page);

    // La redirection est différée après la sauvegarde.
    await expect(page.locator('#panel-global')).toHaveClass(/active/, { timeout: 3000 });
  });

  test('après import XLSX → KPIs affichent les données importées', async ({ page }) => {
    await importerRecords(page);

    expect(await page.evaluate(() => DATA.length)).toBe(TEST_RECORDS.length);
    // Le filtre par défaut conserve les deux accompagnements parmi les trois lignes.
    await expect(page.locator('#kpi-global .kpi-value').first()).toHaveText('2');
  });

  test('après import XLSX → FAB import disparaît', async ({ page }) => {
    await importerRecords(page);

    await expect(page.locator('#fab-import')).toBeHidden();
  });

  test('après import XLSX → badge source mis à jour', async ({ page }) => {
    await importerRecords(page);

    const badge = page.locator('#data-source-badge');
    await expect(badge).toContainText('test_gdin.xlsx');
  });

  test('après import XLSX → bannière démo masquée', async ({ page }) => {
    await importerRecords(page);

    await expect(page.locator('#import-banner')).toBeHidden();
  });

});

test.describe('Boot sans réseau externe', () => {

  // Les librairies étaient chargées depuis cdnjs : sans accès à ce domaine,
  // Chart n'était jamais défini et la page restait blanche. Ce test coupe
  // tout ce qui n'est pas local à l'application et vérifie qu'elle démarre quand
  // même. Le supprimer revient à rouvrir la panne.
  test.beforeEach(async ({ page }) => {
    await page.route('**/*', route => {
      const url = route.request().url();
      return url.startsWith('file://') || APP_ORIGIN && new URL(url).origin === APP_ORIGIN
        ? route.continue() : route.abort();
    });
  });

  test('les librairies sont définies malgré le réseau coupé', async ({ page }) => {
    await loadFresh(page);
    const libs = await page.evaluate(() => ({
      chart: typeof window.Chart,
      leaflet: typeof window.L,
      xlsx: typeof window.XLSX,
    }));
    expect(libs).toEqual({ chart: 'function', leaflet: 'object', xlsx: 'object' });
  });

  test('le dashboard affiche ses KPIs malgré le réseau coupé', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    await expect(page.locator('#panel-global')).toHaveClass(/active/);
    const kpiValues = page.locator('#kpi-global .kpi-value');
    expect(await kpiValues.count()).toBeGreaterThan(0);
    expect((await kpiValues.first().textContent())?.trim()).not.toBe('');
  });

  test('les polices sont servies depuis le dépôt', async ({ page }) => {
    await loadFresh(page);
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.fonts.check('600 16px "Space Grotesk"');
    });
    expect(loaded).toBe(true);
  });

});

test.describe('Classement des communes', () => {

  // Un libellé numérique — « 47 », code postal saisi à la place du nom —
  // passait devant « Agen » dans tous les classements, JavaScript replaçant
  // les clés entières en tête des objets. Ce test lit l'ordre tel que la page
  // le produit, pas seulement la fonction pure.
  const RECS = ['Agen', 'Agen', 'Agen', 'Agen', 'Agen', 'Fumel', 'Fumel', '47']
    .map((commune, i) => ({
      date_demande: '2025-03-10', date_action: '2025-03-12', conum: 'MARTIN Paul',
      cms: 'CMS Agen', lieu_raw: 'CMS Agen', commune, themas: ['Numérique de base'],
      type_action: ['Accompagnement'], orienteur: 'CAF', motif: 'x',
      benef_connu: false, urgence: false, etat: 'Réalisée',
      date_planifiee: '2025-03-10', date_realisation: '2025-03-12', id_demande: 'id' + i,
    }));

  test('un libellé numérique ne passe pas devant la commune la plus fréquente', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    await importerRecords(page, RECS, 'communes.xlsx');
    await page.waitForFunction(() => typeof DATA !== 'undefined' && DATA.length === 8, { timeout: 10000 });

    const classement = await page.evaluate(() => countEntries(DATA, 'commune'));
    expect(classement[0]).toEqual(['Agen', 5]);
    expect(classement.map(e => e[0])).toEqual(['Agen', 'Fumel', '47']);
  });

  test('l\'ancien comportement reste reproductible, donc la correction porte', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    await importerRecords(page, RECS, 'communes.xlsx');
    await page.waitForFunction(() => typeof DATA !== 'undefined' && DATA.length === 8, { timeout: 10000 });

    // count() rend toujours un objet : « 47 » y remonte en tête. C'est
    // précisément pourquoi les classements ne doivent plus l'utiliser.
    const parObjet = await page.evaluate(() => Object.keys(count(DATA, 'commune'))[0]);
    expect(parObjet).toBe('47');
  });

});

test.describe('Garde-fous IndexedDB', () => {

  // Un import qui se fige après « N enregistrements », sans message, venait
  // d'une ouverture IndexedDB qui ne répondait jamais : le await restait
  // pendant et le code qui suit l'import — y compris son message d'erreur —
  // ne s'exécutait pas. Ces tests vérifient que l'échec se produit au lieu
  // de se taire.
  test.beforeEach(async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
  });

  test('une ouverture bloquée par un autre onglet échoue au lieu de rester pendante', async ({ page }) => {
    const r = await page.evaluate(async () => {
      const vrai = indexedDB.open;
      indexedDB.open = () => { const req = {}; setTimeout(() => req.onblocked && req.onblocked(), 10); return req; };
      try { await _idbOpen(); return 'résolu'; }
      catch (e) { return 'rejeté: ' + e.message; }
      finally { indexedDB.open = vrai; }
    });
    expect(r).toContain('rejeté');
    expect(r).toContain('autre onglet');
  });

  test('une écriture sur ouverture bloquée rend false, sans figer', async ({ page }) => {
    const r = await page.evaluate(async () => {
      const vrai = indexedDB.open;
      indexedDB.open = () => { const req = {}; setTimeout(() => req.onblocked && req.onblocked(), 10); return req; };
      try { return await _idbPut('cle-test', [1, 2, 3]); }
      finally { indexedDB.open = vrai; }
    });
    expect(r).toBe(false);
  });

  test('une lecture sur ouverture bloquée rend null, sans figer', async ({ page }) => {
    const r = await page.evaluate(async () => {
      const vrai = indexedDB.open;
      indexedDB.open = () => { const req = {}; setTimeout(() => req.onblocked && req.onblocked(), 10); return req; };
      try { return await _idbGet('cle-test'); }
      finally { indexedDB.open = vrai; }
    });
    expect(r).toBeNull();
  });

  test('l\'ouverture est plafonnée dans le temps', async ({ page }) => {
    // Une ouverture muette : aucun événement n'est jamais émis.
    const r = await page.evaluate(async () => {
      return { delai: typeof IDB_DELAI_MAX === 'number' ? IDB_DELAI_MAX : null };
    });
    expect(r.delai).toBeGreaterThan(0);
    expect(r.delai).toBeLessThanOrEqual(30000);
  });

});

test.describe('Garde-fous IndexedDB — contre-preuve', () => {

  test('l\'implémentation d\'origine restait pendante sur une ouverture bloquée', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    // Rejoue l'ancienne version, sans onblocked ni délai, sur la même panne.
    // Si elle se résolvait, le garde-fou ajouté ne servirait à rien.
    const issue = await page.evaluate(async () => {
      const ouvrirAncienneManiere = () => new Promise((res, rej) => {
        const r = {};
        setTimeout(() => r.onblocked && r.onblocked(), 10);
        r.onsuccess = e => res(e.target.result);
        r.onerror = e => rej(e.target.error);
      });
      return Promise.race([
        ouvrirAncienneManiere().then(() => 'résolu', () => 'rejeté'),
        new Promise(res => setTimeout(() => res('toujours pendante'), 2000)),
      ]);
    });
    expect(issue).toBe('toujours pendante');
  });

});

// ── Balayage des panneaux ────────────────────────────────────────────────────
// Les tests unitaires couvrent gdin-pure.js : ce que les fonctions calculent.
// Ils ne disent rien de ce qu'on leur donne à calculer ni de ce que la page
// affiche. Trois défauts sont passés au travers le 20/09/2026 — l'onglet
// Fiabilité lisait toute la base au lieu des données filtrées, le filtre de
// type y faisait afficher « Prises de contact : 0 », et un bandeau affirmait
// un défaut déjà corrigé. Ce balayage ouvre chaque panneau sous plusieurs
// filtres et échoue sur ce qu'aucune relecture ne garantit.

/** Jeu de référence : volumes connus, donc invariants vérifiables. */
function jeuDeTest() {
  const rec = [];
  const cms = ['CMS Marmande', 'CMS Agen Tapie', 'CMS Nérac'];
  // Libellés bruts du fichier source : le parseur ne reconnaît pas « CMS Marmande »
  // tel quel, il le range en « Autre structure » (CMS_MAP_RAW, gdin-pure.js).
  const lieuxSource = ['Centre Médico-Social de Marmande', 'Centre Médico-Social Agen Tapie', 'CMS Nérac'];
  const conseillers = ['NOM-A Prenom', 'NOM-B Prenom'];
  const themas = ['Logement', 'Emploi', 'Santé'];
  for (let a = 0; a < 3; a++) {
    const annee = 2024 + a;
    for (let i = 0; i < 30; i++) {
      const type = i % 3 === 0 ? 'Accompagnement' : i % 3 === 1 ? 'Prise de contact' : 'Atelier';
      // La qualité de saisie s'améliore d'une année sur l'autre : sans cela les
      // années seraient indiscernables et le test de réaction au filtre ne
      // prouverait rien.
      const conumVide = i % (2 + a * 3) === 0;
      rec.push({
        date_demande: `${annee}-0${(i % 9) + 1}-1${i % 9}`,
        date_action: `${annee}-0${(i % 9) + 1}-2${i % 9}`,
        id_demande: `${annee}${i}`,
        conum: conumVide ? '' : conseillers[i % 2],
        cms: cms[i % 3], lieu_raw: lieuxSource[i % 3], structure: '', commune: 'Agen',
        // Le parseur déduit un conseiller manquant : la qualité de saisie qui varie
        // d'une année à l'autre porte donc sur les thématiques vides.
        themas: i % (2 + a * 3) === 0 ? [] : [themas[i % 3]],
        type_action: [type], orienteur: 'CAF', motif: '',
        benef_connu: i % 2 === 0, urgence: i % 7 === 0,
        etat: i % 4 === 0 ? 'Non réalisée' : 'Réalisée',
        date_planifiee: null, date_realisation: `${annee}-0${(i % 9) + 1}-2${i % 9}`,
      });
    }
  }
  return rec;
}

async function importerJeu(page) {
  await importerRecords(page, jeuDeTest(), 'test.xlsx');
}

const ONGLETS = ['global', 'evolution', 'par-cms', 'par-conum', 'orienteurs', 'ateliers', 'rapport', 'fiabilite', 'etats'];
const FILTRES = [
  { nom: 'sans filtre', type: '', annees: null },
  { nom: 'année récente seule', type: '', annees: ['2026'] },
  { nom: 'année ancienne seule', type: '', annees: ['2024'] },
  { nom: 'type Atelier', type: 'Atelier', annees: null },
];

test.describe('Balayage des panneaux', () => {

  test('aucun panneau ne produit NaN, undefined ou [object Object]', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    const fautifs = await page.evaluate(({ ONGLETS, FILTRES }) => {
      const out = [];
      for (const f of FILTRES) for (const o of ONGLETS) {
        document.getElementById('typeFilter').value = f.type;
        activeYears = f.annees ? new Set(f.annees) : new Set(ALL_YEARS);
        const btn = document.querySelector(`[onclick*="'${o}'"]`);
        if (btn) btn.click();
        const txt = (document.getElementById('panel-' + o) || {}).textContent || '';
        if (/\bNaN\b|undefined|\[object Object\]|Infinity/.test(txt)) out.push(`${f.nom} / ${o}`);
      }
      return out;
    }, { ONGLETS, FILTRES });
    expect(fautifs, 'valeurs cassées affichées').toEqual([]);
  });

  test('aucun panneau ne reste vide sous un filtre', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    const vides = await page.evaluate(({ ONGLETS, FILTRES }) => {
      const out = [];
      for (const f of FILTRES) for (const o of ONGLETS) {
        document.getElementById('typeFilter').value = f.type;
        activeYears = f.annees ? new Set(f.annees) : new Set(ALL_YEARS);
        const btn = document.querySelector(`[onclick*="'${o}'"]`);
        if (btn) btn.click();
        const p = document.getElementById('panel-' + o);
        if (p && p.textContent.replace(/\s+/g, ' ').trim().length < 40) out.push(`${f.nom} / ${o}`);
      }
      return out;
    }, { ONGLETS, FILTRES });
    expect(vides, 'panneaux vides').toEqual([]);
  });

  // Régression du 20/09/2026 : avec un filtre de type actif, l'onglet affichait
  // « Prises de contact : 0 ». Exact pour le sous-ensemble, absurde à lire.
  test('le filtre de type ne vide aucun indicateur de fiabilité', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    const zeros = await page.evaluate(() => {
      document.getElementById('typeFilter').value = 'Accompagnement';
      document.querySelector('[onclick*="\'fiabilite\'"]').click();
      const t = document.querySelector('#fia-indicateurs table');
      return [...t.querySelectorAll('tbody tr')]
        .map(tr => [...tr.querySelectorAll('td')].map(td => td.textContent.trim()))
        .filter(c => c[1] === '0').map(c => c[0]);
    });
    expect(zeros, 'indicateurs à zéro sous un filtre de type').toEqual([]);
  });

  // Régression du 20/09/2026 : renderFiabilite() lisait DATA, donc changer
  // d'année ne changeait rien à l'écran.
  test('les indicateurs de fiabilité suivent le filtre années', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    const [a, b] = await page.evaluate(() => {
      const lire = () => { renderFiabilite(); return document.getElementById('fia-synthese').textContent; };
      document.querySelector('[onclick*="\'fiabilite\'"]').click();
      activeYears = new Set(['2024']); const x = lire();
      activeYears = new Set(['2026']); const y = lire();
      return [x, y];
    });
    expect(a, 'la fiabilité ne réagit pas au changement d\'année').not.toEqual(b);
  });
});

test.describe('Lisibilité des listes déroulantes', () => {

  // Le menu déroulant natif s'ouvre hors de la page, sur un fond système
  // blanc. Sans fond opaque explicite, les options héritent du color du
  // select — clair en thème sombre — et deviennent invisibles : l'utilisateur
  // voit une liste vide alors qu'elle est peuplée. Constaté le 20/09/2026 sur
  // le sélecteur de conseiller, en production.
  const LUMINANCE = `(c) => {
    const [r, g, b] = c.match(/[\\d.]+/g).map(Number);
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }`;

  async function auditOptions(page) {
    return page.evaluate(`(() => {
      const lum = ${LUMINANCE};
      const out = [];
      document.querySelectorAll('select').forEach((sel) => {
        const opt = sel.querySelector('option');
        if (!opt) return;
        const st = getComputedStyle(opt);
        const fond = st.backgroundColor;
        const alpha = fond.startsWith('rgba') ? Number(fond.match(/[\\d.]+/g)[3]) : 1;
        const l1 = lum(st.color), l2 = lum(fond);
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        out.push({ id: sel.id || sel.className, fond, couleur: st.color, alpha, ratio });
      });
      return out;
    })()`);
  }

  test('le sélecteur de conseiller est peuplé après import', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    await importerRecords(page);
    await page.waitForFunction(() => typeof DATA !== 'undefined' && DATA.length > 0, { timeout: 10000 });
    const n = await page.locator('#sel-conum option').count();
    expect(n).toBeGreaterThan(0);
  });

  test('les options ont un fond opaque et lisible en thème sombre', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    const audit = await auditOptions(page);
    expect(audit.length).toBeGreaterThan(0);
    const fautifs = audit.filter(o => o.alpha < 1 || o.ratio < 4.5);
    expect(fautifs, JSON.stringify(fautifs, null, 1)).toEqual([]);
  });

  test('les options restent lisibles en thème clair', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    await page.evaluate(() => document.body.classList.add('light-mode'));
    const audit = await auditOptions(page);
    const fautifs = audit.filter(o => o.alpha < 1 || o.ratio < 4.5);
    expect(fautifs, JSON.stringify(fautifs, null, 1)).toEqual([]);
  });

});

test.describe('Fond de carte', () => {

  // CARTO a fermé l'accès libre à ses tuiles : le serveur renvoyait un
  // filigrane « API KEY REQUIRED » en travers de la carte, en production, sans
  // qu'aucune ligne du dépôt ait changé. Ces tests verrouillent le fait que le
  // fond de carte ne dépend d'aucune clé et que les deux cartes servent la
  // même source.
  test('aucune tuile ne dépend d\'un fournisseur à clé', async ({ page }) => {
    await loadFresh(page);
    const src = await page.evaluate(() => typeof TUILES_URL !== 'undefined' ? TUILES_URL : null);
    expect(src).toBeTruthy();
    expect(src).not.toMatch(/cartocdn|apikey|api_key|access[-_]?token|\{key\}/i);
    expect(src).toMatch(/^https:\/\//);
  });

  test('les deux cartes partagent la même source', async ({ page }) => {
    await loadFresh(page);
    const appels = await page.evaluate(() => {
      const html = document.documentElement.innerHTML;
      return (html.match(/L\.tileLayer\(([^,)]+)/g) || []).map(s => s.replace('L.tileLayer(', '').trim());
    });
    expect(appels.length).toBeGreaterThanOrEqual(2);
    expect([...new Set(appels)]).toEqual(['TUILES_URL']);
  });

  test('l\'attribution du fond de carte est renseignée', async ({ page }) => {
    await loadFresh(page);
    const a = await page.evaluate(() => typeof TUILES_ATTRIB !== 'undefined' ? TUILES_ATTRIB : null);
    expect(a).toBeTruthy();
    expect(a).toMatch(/OpenStreetMap/i);
  });

});

test.describe('Lisibilité par-dessus la carte', () => {

  // Tout ce qui se pose sur le fond de carte a besoin d'un fond opaque : les
  // couleurs de la carte ne sont pas maîtrisées. Les variables de thème sont
  // translucides (--s1 vaut rgba(255,255,255,.028)) et ne conviennent pas.
  // Le défaut ne s'est vu qu'au passage de CartoDB, presque blanc, à OSM,
  // coloré : le popup laissait voir la carte au travers.
  const CLASSES = [
    'leaflet-popup-content-wrapper',
    'leaflet-popup-tip',
    'leaflet-label-dark',
  ];

  async function opacites(page, clair) {
    return page.evaluate(({ classes, clair }) => {
      document.body.classList.toggle('light-mode', clair);
      return classes.map((cls) => {
        const d = document.createElement('div');
        d.className = cls;
        document.body.appendChild(d);
        const fond = getComputedStyle(d).backgroundColor;
        d.remove();
        const m = fond.match(/[\d.]+/g) || [];
        return { cls, fond, alpha: fond.startsWith('rgba') ? Number(m[3]) : 1 };
      });
    }, { classes: CLASSES, clair });
  }

  test('les éléments posés sur la carte sont opaques en thème sombre', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    const res = await opacites(page, false);
    const transparents = res.filter(o => o.alpha < 0.85);
    expect(transparents, JSON.stringify(transparents, null, 1)).toEqual([]);
  });

  test('ils le restent en thème clair', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    const res = await opacites(page, true);
    const transparents = res.filter(o => o.alpha < 0.85);
    expect(transparents, JSON.stringify(transparents, null, 1)).toEqual([]);
  });

});

test.describe('Fond de carte neutre', () => {

  // Un fond bavard concurrence les cercles de données au lieu de les porter.
  // La désaturation ne doit toucher que le calque des tuiles : les cercles et
  // les étiquettes vivent dans overlay-pane et gardent leurs couleurs.
  async function filtreDe(page, cls, clair) {
    return page.evaluate(({ cls, clair }) => {
      document.body.classList.toggle('light-mode', clair);
      const d = document.createElement('div');
      d.className = cls;
      document.body.appendChild(d);
      const f = getComputedStyle(d).filter;
      d.remove();
      return f;
    }, { cls, clair });
  }

  test('les tuiles sont désaturées dans les deux thèmes', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    expect(await filtreDe(page, 'leaflet-tile-pane', false)).toMatch(/grayscale/);
    expect(await filtreDe(page, 'leaflet-tile-pane', true)).toMatch(/grayscale/);
  });

  test('les données posées sur la carte gardent leurs couleurs', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    for (const cls of ['leaflet-overlay-pane', 'leaflet-marker-pane', 'leaflet-tooltip-pane']) {
      const f = await filtreDe(page, cls, false);
      expect(f, `${cls} ne doit pas être désaturé`).not.toMatch(/grayscale/);
    }
  });

});

test.describe('Panneau de filtres mobile', () => {

  // Le panneau était enfant du <header>, qui porte un backdrop-filter. Or un
  // backdrop-filter sur un ancêtre crée un contexte de conteneur pour
  // position:fixed : le panneau se positionnait par rapport au header au lieu
  // de l'écran et sortait par le haut (top -216px sur un écran de 915px).
  // Panneau et croix étaient hors d'atteinte — la croix passait pour cassée.
  test.use({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });

  async function ouvrir(page) {
    await loadFresh(page);
    await dismissLanding(page);
    await page.evaluate(() => openFilterDrawer());
    await page.waitForTimeout(350);
  }

  test('le panneau ouvert tient dans l\'écran', async ({ page }) => {
    await ouvrir(page);
    const r = await page.evaluate(() => {
      const d = document.getElementById('filter-drawer').getBoundingClientRect();
      return { top: d.top, bottom: d.bottom, ecran: window.innerHeight };
    });
    expect(r.top, 'le panneau sort par le haut').toBeGreaterThanOrEqual(0);
    expect(r.bottom, 'le panneau sort par le bas').toBeLessThanOrEqual(r.ecran);
  });

  test('aucun ancêtre ne détourne le position:fixed du panneau', async ({ page }) => {
    await ouvrir(page);
    const coupables = await page.evaluate(() => {
      const out = [];
      let n = document.getElementById('filter-drawer').parentElement;
      while (n && n !== document.documentElement) {
        const s = getComputedStyle(n);
        if (s.transform !== 'none' || s.filter !== 'none' || s.backdropFilter !== 'none' || s.perspective !== 'none') {
          out.push(n.tagName + (n.id ? '#' + n.id : ''));
        }
        n = n.parentElement;
      }
      return out;
    });
    expect(coupables, JSON.stringify(coupables)).toEqual([]);
  });

  test('la croix offre une cible tactile suffisante', async ({ page }) => {
    await ouvrir(page);
    const r = await page.evaluate(() => {
      const c = document.querySelector('#filter-drawer .drawer-close').getBoundingClientRect();
      return { w: c.width, h: c.height };
    });
    expect(r.w, 'largeur de la croix').toBeGreaterThanOrEqual(44);
    expect(r.h, 'hauteur de la croix').toBeGreaterThanOrEqual(44);
  });

  test('la croix ferme réellement le panneau au doigt', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#filter-drawer .drawer-close').tap();
    await page.waitForTimeout(350);
    const ouvert = await page.evaluate(() => document.getElementById('filter-drawer').classList.contains('open'));
    expect(ouvert).toBe(false);
  });

  test('le panneau ne mange pas la moitié de l\'écran', async ({ page }) => {
    await ouvrir(page);
    const pct = await page.evaluate(() => {
      const d = document.getElementById('filter-drawer').getBoundingClientRect();
      return d.height / window.innerHeight;
    });
    expect(pct).toBeLessThan(0.5);
  });

});

test.describe('Onglet États', () => {

  // Le bloc vivait dans l'onglet Import avec ses propres listes année / CMS /
  // conseiller. Deux jeux de filtres coexistaient : l'écran pouvait montrer
  // 2024 pendant que le reste du tableau de bord montrait 2026, sans que rien
  // ne le signale. Ces tests verrouillent le branchement sur les filtres
  // généraux et l'absence de filtres locaux.

  async function ouvrirEtats(page) {
    await page.evaluate(() => {
      document.querySelector('[onclick*="\'etats\'"]').click();
    });
  }

  async function totalEtats(page) {
    return page.evaluate(() => {
      const kpis = document.querySelectorAll('#act-kpi .kpi-value');
      return kpis.length ? Number(kpis[kpis.length - 1].textContent) : null;
    });
  }

  test("l'onglet existe et se peuple après import", async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    await ouvrirEtats(page);
    const etat = await page.evaluate(() => ({
      visible: document.getElementById('act-dashboard').style.display === 'block',
      lignesCms: document.querySelectorAll('#tbody-act-cms tr').length,
      lignesConum: document.querySelectorAll('#tbody-act-conum tr').length,
    }));
    expect(etat.visible, 'le bloc doit être affiché').toBe(true);
    expect(etat.lignesCms, 'table par structure vide').toBeGreaterThan(1);
    expect(etat.lignesConum, 'table par conseiller vide').toBeGreaterThan(0);
  });

  test('le panneau devient réellement visible, pas seulement peuplé', async ({ page }) => {
    // Une première version de ces tests ne vérifiait que le contenu des
    // tables : elle serait passée avec un panneau resté masqué.
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    await ouvrirEtats(page);
    const vu = await page.evaluate(() => {
      const p = document.getElementById('panel-etats');
      return {
        actifs: [...document.querySelectorAll('.panel.active')].map((x) => x.id),
        display: getComputedStyle(p).display,
        onglet: document.querySelector('[onclick*="\'etats\'"]').classList.contains('active'),
      };
    });
    expect(vu.actifs, 'un seul panneau actif').toEqual(['panel-etats']);
    expect(vu.display).not.toBe('none');
    expect(vu.onglet, 'le bouton de barre latérale doit être actif').toBe(true);
  });

  test('aucun filtre local ne subsiste dans la page', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    const restes = await page.evaluate(() =>
      ['act-year', 'act-cms-filter', 'act-conum', 'act-year-chips']
        .filter((id) => document.getElementById(id) !== null));
    expect(restes, 'filtres locaux encore présents').toEqual([]);
  });

  test('les chiffres suivent le filtre années général', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    await ouvrirEtats(page);
    const toutes = await totalEtats(page);
    await page.evaluate(() => { activeYears = new Set(['2024']); refreshAll(); });
    const une = await totalEtats(page);
    expect(toutes, 'total sur toutes les années').toBeGreaterThan(0);
    expect(une, 'une seule année doit donner moins').toBeLessThan(toutes);
  });

  test('les chiffres suivent la période générale', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    await ouvrirEtats(page);
    const avant = await totalEtats(page);
    await page.evaluate(() => {
      document.getElementById('dFrom').value = '2026-01-01';
      refreshAll();
    });
    const apres = await totalEtats(page);
    expect(apres, 'une période plus courte doit donner moins').toBeLessThan(avant);
  });

  test("le filtre de type ne vide pas l'onglet", async ({ page }) => {
    // ACTIONS_DATA ne contient que des accompagnements : appliquer le type
    // global viderait l'écran dès qu'on choisit « Atelier ». Choix assumé,
    // aligné sur l'onglet Fiabilité.
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    await ouvrirEtats(page);
    await page.evaluate(() => {
      document.getElementById('typeFilter').value = 'Atelier';
      refreshAll();
    });
    expect(await totalEtats(page), "l'onglet ne doit pas se vider").toBeGreaterThan(0);
  });

  test("le bloc a quitté l'onglet Import", async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    const dansImport = await page.evaluate(() =>
      document.getElementById('panel-import').contains(document.getElementById('act-dashboard')));
    expect(dansImport, 'le bloc est resté dans Import').toBe(false);
  });

});

test.describe('Graphes de types d\'action', () => {

  // Le filtre « Type d'action » vaut « Accompagnement » par défaut. Ces deux
  // graphes étaient alimentés par getFiltered(), qui applique ce filtre : à
  // l'ouverture ils ne montraient qu'une seule série, dont la valeur est déjà
  // le KPI principal. Ils lisent désormais getFilteredSansType().

  test('la répartition par type montre plusieurs types sous le filtre par défaut', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    const vu = await page.evaluate(() => ({
      filtre: document.getElementById('typeFilter').value,
      labels: charts['ch-types'].data.labels,
    }));
    expect(vu.filtre, 'le filtre par défaut doit bien être un type précis').toBe('Accompagnement');
    expect(vu.labels.length, 'un seul type affiché').toBeGreaterThan(1);
  });

  test("l'évolution mensuelle par type empile plusieurs types", async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    await page.evaluate(() => {
      document.querySelector('[onclick*="\'evolution\'"]').click();
    });
    const series = await page.evaluate(() => charts['ch-type-monthly'].data.datasets.map((d) => d.label));
    expect(series.length, 'une seule série empilée').toBeGreaterThan(1);
  });

  test('contre-preuve : alimentés par getFiltered() ils retombent à un seul type', async ({ page }) => {
    // Sans ceci, les deux tests ci-dessus passeraient encore si le correctif
    // disparaissait et que le filtre par défaut changeait pour « Tous ».
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    const n = await page.evaluate(() => {
      const keys = allTypeKeys(getFiltered());
      return keys.length;
    });
    expect(n, "l'implémentation d'origine doit bien être fautive").toBe(1);
  });

  test('les deux graphes suivent quand même la période et les années', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    const avant = await page.evaluate(() =>
      charts['ch-types'].data.datasets[0].data.reduce((a, b) => a + b, 0));
    await page.evaluate(() => { activeYears = new Set(['2024']); refreshAll(); });
    const apres = await page.evaluate(() =>
      charts['ch-types'].data.datasets[0].data.reduce((a, b) => a + b, 0));
    expect(apres, 'une seule année doit donner moins').toBeLessThan(avant);
  });

});

test.describe('Axe des courbes d\'évolution', () => {

  // Les courbes tiraient leur axe des mois présents dans les données : un mois
  // sans activité disparaissait au lieu de s'afficher à zéro, et deux points
  // voisins à l'écran pouvaient être séparés de plusieurs mois réels. Mesuré
  // le 21/09/2026 sur le Rapport : 10 points pour une période de 36 mois.

  async function ouvrirRapportSurLaPlusGrosseCombinaison(page) {
    return page.evaluate(async () => {
      document.querySelector('[onclick*="\'rapport\'"]').click();
      await new Promise((r) => setTimeout(r, 300));
      const c = {};
      getFiltered().forEach((r) => {
        if (r.conum && r.cms) c[r.conum + '|' + r.cms] = (c[r.conum + '|' + r.cms] || 0) + 1;
      });
      const best = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
      const [cn, cm] = best[0].split('|');
      const sc = document.getElementById('sel-rpt-conum');
      sc.value = cn; sc.dispatchEvent(new Event('change'));
      await new Promise((r) => setTimeout(r, 400));
      const sm = document.getElementById('sel-rpt-cms');
      sm.value = cm; sm.dispatchEvent(new Event('change'));
      await new Promise((r) => setTimeout(r, 700));
      return best[1];
    });
  }

  test("l'évolution du Rapport couvre toute la période, mois creux compris", async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    await ouvrirRapportSurLaPlusGrosseCombinaison(page);
    const vu = await page.evaluate(() => {
      const f = document.getElementById('dFrom').value;
      const t = document.getElementById('dTo').value;
      return {
        attendus: moisDeLaPeriode(f, t, activeYears).length,
        affiches: charts['ch-rpt-evol'].data.labels.length,
        mensuelEtats: charts['ch-rpt-act-monthly'].data.labels.length,
      };
    });
    expect(vu.affiches, "l'axe doit couvrir la période entière").toBe(vu.attendus);
    expect(vu.mensuelEtats, 'même axe pour les réalisés / non réalisés').toBe(vu.attendus);
  });

  test('le total affiché ne change pas : on ajoute des zéros, pas des dossiers', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    const dossiers = await ouvrirRapportSurLaPlusGrosseCombinaison(page);
    const total = await page.evaluate(() =>
      charts['ch-rpt-evol'].data.datasets[0].data.reduce((a, b) => a + b, 0));
    expect(total).toBe(dossiers);
  });

  test("contre-preuve : l'axe tiré des données est plus court", async ({ page }) => {
    // Sans ceci, le test ci-dessus passerait encore si l'axe redevenait celui
    // des données sur un jeu où tous les mois sont remplis.
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    await ouvrirRapportSurLaPlusGrosseCombinaison(page);
    const vu = await page.evaluate(() => {
      const f = document.getElementById('dFrom').value;
      const t = document.getElementById('dTo').value;
      const conum = document.getElementById('sel-rpt-conum').value;
      const cms = document.getElementById('sel-rpt-cms').value;
      const cmN = normCms(cms) || cms;
      const data = getFiltered().filter((r) => r.conum === conum && (r.cms === cms || r.cms === cmN));
      return {
        depuisLesDonnees: new Set(data.map((r) => r.date_demande.slice(0, 7))).size,
        depuisLaPeriode: moisDeLaPeriode(f, t, activeYears).length,
      };
    });
    expect(vu.depuisLesDonnees, "l'ancien axe doit bien être plus court")
      .toBeLessThan(vu.depuisLaPeriode);
  });

  test('le slide « Non réalisés » du diaporama garde le même axe que le CR', async ({ page }) => {
    // Règle CR ↔ Diapo : les deux doivent montrer la même chose.
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    const src = await page.evaluate(() => {
      const fn = String(drSlideNonReal);
      // Viser l'axe des mois seulement : la liste des ANNÉES se construit
      // légitimement depuis les données pour le graphe N vs N-1.
      return {
        axeComplet: /const months=moisDeLaPeriode/.test(fn),
        axeDonnees: /const months=\[\.\.\.new Set/.test(fn),
      };
    });
    expect(src.axeComplet, 'le slide doit utiliser moisDeLaPeriode').toBe(true);
    expect(src.axeDonnees, "l'axe tiré des données ne doit plus s'y trouver").toBe(false);
  });

});

test.describe('Info-bulles au doigt', () => {

  // Sur mobile, ni l'attribut `title` ni une règle :hover ne s'ouvrent au tap.
  // Les pastilles de vigilance des KPI portaient leur explication dans un
  // `title` : sur téléphone on voyait la pastille sans pouvoir lire ce qu'elle
  // disait. Tout passe désormais par drAfficherBulle(), déclenché au clic.

  test.use({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });

  async function preparer(page) {
    await loadFresh(page);
    await dismissLanding(page);
    await importerJeu(page);
  }

  // La fermeture se teste par un clic réel sur un élément sans info-bulle, pas
  // par un point de l'écran : la zone de contact d'un tap déborde le point
  // visé et atterrit sur un KPI voisin, qui porte son propre data-tip et
  // rouvre la bulle. Le tap réel reste couvert par les tests d'ouverture.
  async function fermerAilleurs(page) {
    await page.evaluate(() => {
      const neutre = [...document.querySelectorAll('.card-title, h2, .sb-divider')]
        .find((e) => !e.closest('[data-tip]') && !e.closest('.dr-q')) || document.body;
      neutre.click();
    });
    await page.waitForTimeout(200);
  }

  test('une pastille de vigilance ouvre sa bulle au tap', async ({ page }) => {
    await preparer(page);
    const pastille = page.locator('.pt-vig').first();
    await pastille.waitFor({ state: 'attached', timeout: 5000 });
    await pastille.scrollIntoViewIfNeeded();
    await pastille.tap();
    const vu = await page.evaluate(() => {
      const t = document.getElementById('dr-insight-tip');
      return { affichee: getComputedStyle(t).display, texte: t.textContent };
    });
    expect(vu.affichee, 'la bulle doit être visible').toBe('block');
    expect(vu.texte, "elle doit porter l'écart mesuré").toMatch(/écart mesuré/);
  });

  test('la bulle reste entièrement dans l\'écran', async ({ page }) => {
    await preparer(page);
    const pastille = page.locator('.pt-vig').first();
    await pastille.waitFor({ state: 'attached', timeout: 5000 });
    await pastille.scrollIntoViewIfNeeded();
    await pastille.tap();
    const d = await page.evaluate(() => {
      const b = document.getElementById('dr-insight-tip').getBoundingClientRect();
      return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: innerWidth, h: innerHeight };
    });
    expect(d.l).toBeGreaterThanOrEqual(0);
    expect(d.r).toBeLessThanOrEqual(d.w);
    expect(d.t).toBeGreaterThanOrEqual(0);
    expect(d.b).toBeLessThanOrEqual(d.h);
  });

  test('le fond de la bulle est opaque dans les deux thèmes', async ({ page }) => {
    // --s2 vaut rgba(255,255,255,.046) en thème sombre : la bulle laissait lire
    // le KPI au travers. Même piège que les options de <select>. Le fond ne
    // dépend pas de l'ouverture, on mesure la règle appliquée à l'élément.
    await preparer(page);
    const pastille = page.locator('.pt-vig').first();
    await pastille.waitFor({ state: 'attached', timeout: 5000 });
    await pastille.scrollIntoViewIfNeeded();
    await pastille.tap();
    const alpha = () => page.evaluate(() => {
      const bg = getComputedStyle(document.getElementById('dr-insight-tip')).backgroundColor;
      const m = bg.match(/[\d.]+/g);
      return m && m.length > 3 ? parseFloat(m[3]) : 1;
    });
    expect(await alpha(), 'fond translucide en thème sombre').toBe(1);
    await page.evaluate(() => document.body.classList.add('light-mode'));
    expect(await alpha(), 'fond translucide en thème clair').toBe(1);
  });

  test('un tap ailleurs referme la bulle', async ({ page }) => {
    await preparer(page);
    const pastille = page.locator('.pt-vig').first();
    await pastille.waitFor({ state: 'attached', timeout: 5000 });
    await pastille.scrollIntoViewIfNeeded();
    await pastille.tap();
    expect(await page.evaluate(() =>
      getComputedStyle(document.getElementById('dr-insight-tip')).display)).toBe('block');
    await fermerAilleurs(page);
    expect(await page.evaluate(() =>
      getComputedStyle(document.getElementById('dr-insight-tip')).display)).toBe('none');
  });

  test('un KPI à data-tip ouvre aussi sa bulle au tap', async ({ page }) => {
    await preparer(page);
    const kpi = page.locator('.kpi[data-tip]').first();
    await kpi.scrollIntoViewIfNeeded();
    await kpi.tap();
    expect(await page.evaluate(() =>
      getComputedStyle(document.getElementById('dr-insight-tip')).display)).toBe('block');
  });

  test("contre-preuve : le seul `title` ne suffisait pas", async ({ page }) => {
    // Un title reste utile au survol souris, mais il ne doit plus être le seul
    // porteur de l'explication : la pastille doit aussi exposer data-tip.
    await preparer(page);
    const attrs = await page.evaluate(() => {
      const p = document.querySelector('.pt-vig');
      return p ? { title: !!p.getAttribute('title'), tip: !!p.getAttribute('data-tip') } : null;
    });
    expect(attrs, 'aucune pastille rendue').not.toBeNull();
    expect(attrs.tip, 'data-tip manquant : illisible sur mobile').toBe(true);
    expect(attrs.title, 'title conservé pour le survol souris').toBe(true);
  });

});

test.describe('Volume par CMS — courbes comparables', () => {

  // Le graphe était en aires empilées : chaque courbe portait le cumul des
  // précédentes, celle du haut valait le total des six CMS et non le volume du
  // sien, et toutes reprenaient mécaniquement la forme du total. Impossible de
  // comparer les CMS, ce qui est pourtant la seule raison d'être du graphe —
  // le total est déjà donné par l'évolution mensuelle au-dessus.

  async function ouvrirEvolution(page) {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    await page.evaluate(() => document.querySelector('[onclick*="\'evolution\'"]').click());
    await page.waitForTimeout(600);
  }

  test("le graphe n'est pas empilé", async ({ page }) => {
    await ouvrirEvolution(page);
    const c = await page.evaluate(() => {
      const ch = charts['ch-cms-monthly'];
      return {
        axeEmpile: !!(ch.options.scales.y && ch.options.scales.y.stacked),
        sériesEmpilées: ch.data.datasets.some((d) => d.stack !== undefined),
        remplissage: ch.data.datasets.some((d) => d.fill),
      };
    });
    expect(c.axeEmpile, "l'axe Y ne doit pas empiler").toBe(false);
    expect(c.sériesEmpilées, 'aucune série ne doit déclarer de stack').toBe(false);
    expect(c.remplissage, 'des aires superposées non empilées seraient illisibles').toBe(false);
  });

  test('chaque courbe porte le volume de son seul CMS', async ({ page }) => {
    await ouvrirEvolution(page);
    const ok = await page.evaluate(() => {
      const ch = charts['ch-cms-monthly'];
      const labels = ch.data.labels;
      // Recalcul indépendant depuis DATA, pour le mois le plus fourni.
      const parMois = {};
      getFiltered().forEach((r) => {
        const m = r.date_demande.slice(0, 7);
        parMois[m] = (parMois[m] || 0) + 1;
      });
      const moisPlein = Object.entries(parMois).sort((a, b) => b[1] - a[1])[0][0];
      const idx = labels.findIndex((l, i) => {
        // monthLabel() reformate : on retrouve l'index par recalcul du même libellé
        return l === monthLabel(moisPlein);
      });
      if (idx < 0) return { trouve: false };
      const ecarts = ch.data.datasets.map((d) => {
        const attendu = getFiltered()
          .filter((r) => r.cms === d.label && r.date_demande.startsWith(moisPlein)).length;
        return { cms: d.label, affiche: d.data[idx], attendu };
      });
      return { trouve: true, faux: ecarts.filter((e) => e.affiche !== e.attendu) };
    });
    expect(ok.trouve, 'mois de référence introuvable').toBe(true);
    expect(ok.faux, 'une courbe affiche autre chose que le volume de son CMS').toEqual([]);
  });

  test('contre-preuve : des courbes qui se croisent sont impossibles en empilé', async ({ page }) => {
    // En aires empilées, chaque courbe vaut la somme des précédentes : elle
    // leur est donc supérieure ou égale en TOUT point, et deux courbes ne se
    // croisent jamais. Un croisement prouve que l'empilement a bien disparu.
    // Le jeu de test commun ne porte qu'un seul CMS côté accompagnements :
    // il en faut un dédié pour que la propriété soit observable.
    await loadFresh(page); await dismissLanding(page);
    const recs = await page.evaluate(() => {
      const rec = [];
      // Deux CMS aux courbes volontairement inversées d'un mois sur l'autre.
      const plan = { 'CMS Marmande': [9, 2, 9, 2], 'CMS Nérac': [2, 9, 2, 9] };
      Object.entries(plan).forEach(([cms, vals]) => {
        vals.forEach((n, mi) => {
          for (let i = 0; i < n; i++) {
            const m = String(mi + 1).padStart(2, '0');
            rec.push({
              date_demande: `2026-${m}-05`, date_action: `2026-${m}-05`,
              id_demande: `${cms}-${mi}-${i}`, conum: 'NOM-A Prenom',
              cms, lieu_raw: cms, structure: '', commune: 'Agen',
              themas: ['Logement'], type_action: ['Accompagnement'],
              orienteur: 'CAF', motif: '', benef_connu: true, urgence: false,
              etat: 'Réalisée', date_planifiee: null, date_realisation: `2026-${m}-05`,
            });
          }
        });
      });
      return rec;
    });
    await importerRecords(page, recs, 'croisement.xlsx');
    await page.evaluate(() => document.querySelector('[onclick*="\'evolution\'"]').click());
    await page.waitForTimeout(600);

    const r = await page.evaluate(() => {
      const ds = charts['ch-cms-monthly'].data.datasets;
      if (ds.length < 2) return { series: ds.length, croisement: false };
      let croisement = false;
      for (let a = 0; a < ds.length && !croisement; a++) {
        for (let b = a + 1; b < ds.length && !croisement; b++) {
          let auDessus = false, auDessous = false;
          for (let i = 0; i < ds[a].data.length; i++) {
            if (ds[a].data[i] > ds[b].data[i]) auDessus = true;
            if (ds[a].data[i] < ds[b].data[i]) auDessous = true;
          }
          if (auDessus && auDessous) croisement = true;
        }
      }
      return { series: ds.length, croisement };
    });
    expect(r.series, 'il faut au moins deux CMS pour observer un croisement')
      .toBeGreaterThanOrEqual(2);
    expect(r.croisement, "aucun croisement : l'empilement est peut-être revenu").toBe(true);
  });

});

// ── Audit Codex du 20/10/2026 : ce que la suite ne voyait pas ─────────────────
// Ces tests rejouent des PARCOURS (import → fusion → sauvegarde → rechargement
// → réimport) et lisent ce que l'écran affiche, au lieu d'appeler une fonction
// sur un petit jeu d'entrées.

const ENTETE_TSV = ['n° demande', 'date demande', 'date action', 'type action', 'lieu / cms', 'commune', 'conseiller num', 'thematique', 'referent', "libelle de l'etat"].join('\t');
function fichierTsv() {
  const l = (...c) => c.join('\t');
  return [ENTETE_TSV,
    l('100', '01/03/2025', '05/03/2025', 'Accompagnement', 'CMS Tonneins', 'Tonneins', 'Dupont Jean', 'Internet', '', 'Réalisée'),
    l('100', '01/03/2025', '09/03/2025', 'Accompagnement', 'CMS Tonneins', 'Tonneins', '', 'Internet', '', 'Non réalisée'),
    l('100', '01/03/2025', '02/03/2025', 'Prise de contact', 'CMS Tonneins', 'Tonneins', 'Dupont Jean', 'Internet', '', 'Réalisée'),
    l('101', '01/03/2025', '06/03/2025', 'Accompagnement', 'CMS Tonneins', 'Tonneins', 'Dupont Jean', 'Santé', '', 'Réalisée'),
    l('101', '01/03/2025', '', 'Prise de contact', 'CMS Tonneins', 'Tonneins', '', 'Santé', '', 'En cours'),
    l('200', '10/04/2025', '12/04/2025', 'Atelier', 'CMS Tonneins', 'Tonneins', 'Dupont Jean', 'Internet', '', 'Réalisée'),
    l('200', '10/04/2025', '12/04/2025', 'Atelier', 'CMS Tonneins', 'Tonneins', 'Dupont Jean', 'Internet', '', 'Réalisée'),
  ].join('\n');
}
async function importerFichier(page, filename = 'export.xls') {
  await page.evaluate(async ({ tsv, filename }) => {
    const r = parseXlsText(tsv);
    pendingData = { records: r.records, filename, warnings: r.warnings, stats: r.stats };
    await confirmImport();
  }, { tsv: fichierTsv(), filename });
}
const nbLignes = (page) => page.evaluate(() => DATA.length);

test.describe('Parcours complet : réimport, rechargement', () => {

  test('importer trois fois le même fichier n\'ajoute aucune ligne', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerFichier(page);
    const n = await nbLignes(page);
    expect(n).toBe(7);
    await importerFichier(page); await importerFichier(page);
    expect(await nbLignes(page)).toBe(n);
  });

  test('le réimport après rechargement n\'ajoute rien et garde l\'origine des conseillers', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerFichier(page);
    const avant = await page.evaluate(() => DATA.map(r => r.conum_origine).join(','));
    await page.reload();
    await page.waitForFunction(() => typeof window.switchTab === 'function' && dataSource === 'imported', { timeout: 15000 });
    expect(await page.evaluate(() => DATA.map(r => r.conum_origine).join(','))).toBe(avant);
    await dismissLanding(page).catch(() => {});
    await importerFichier(page);
    expect(await nbLignes(page)).toBe(7);
    expect(await page.evaluate(() => DATA.map(r => r.conum_origine).join(','))).toBe(avant);
  });

  test('un nouvel export corrige l\'état d\'une ligne sans la doubler', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerFichier(page);
    await page.evaluate(async (tsv) => {
      const r = parseXlsText(tsv.replace('Non réalisée', 'Réalisée'));
      pendingData = { records: r.records, filename: 'maj.xls', warnings: [], stats: r.stats };
      await confirmImport();
    }, fichierTsv());
    expect(await nbLignes(page)).toBe(7);
    expect(await page.evaluate(() => DATA.filter(r => r.etat === 'Non réalisée').length)).toBe(0);
  });

  test('un XLSX source réimporté après rechargement conserve lignes, rangs et provenance', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerRecords(page);
    const avant = await page.evaluate(() => DATA.map(r => ({ id:r.id_demande, rang:r.rang_ligne, origine:r.conum_origine })));
    await page.reload();
    await page.waitForFunction(() => typeof DATA !== 'undefined' && dataSource === 'imported' && DATA.length === 3);
    await dismissLanding(page);
    await importerRecords(page);
    expect(await nbLignes(page)).toBe(TEST_RECORDS.length);
    expect(await page.evaluate(() => DATA.map(r => ({ id:r.id_demande, rang:r.rang_ligne, origine:r.conum_origine })))).toEqual(avant);
  });
});

test.describe('Sauvegarde et réinitialisation cohérentes', () => {

  test('les anciens motifs disparaissent des quatre copies et de l’export CSV', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    const records = TEST_RECORDS.map((r, i) => ({
      ...r, motif: `MOTIF_PRIVE_TEST_${i}`, conum_origine: 'source', rang_ligne: i + 1,
    }));
    const meta = { filename: 'ancien-test.xls', count: records.length, years: ['2025'], date: '28/10/2026' };
    const nettoyes = records.map(({ motif, ...r }) => r);
    await page.evaluate(async ({ records, meta }) => {
      await _storageQueue;
      localStorage.setItem('gdin_snap_v4', JSON.stringify({ schema: 2, rev: 100, records, meta }));
      localStorage.setItem('gdin_data_v3', JSON.stringify(records));
      localStorage.setItem('gdin_meta_v3', JSON.stringify(meta));
      // Écriture brute : saveToStorage nettoierait déjà les données à amorcer.
      if (!await _idbPut('gdin_snap_v4', { schema: 2, rev: 200, records, meta }) ||
          !await _idbPut('gdin_data_v3', records) || !await _idbPut('gdin_meta_v3', meta)) {
        throw new Error('Amorçage IndexedDB impossible');
      }
    }, { records, meta });

    await page.reload();
    await page.waitForFunction(() => typeof DATA !== 'undefined' && dataSource === 'imported' && DATA.length === 3);
    const etat = await page.evaluate(async () => {
      await _storageQueue;
      return {
        data: DATA.map(r => ({ id: r.id_demande, rang: r.rang_ligne, origine: r.conum_origine, motifPresent: Object.hasOwn(r, 'motif') })),
        lsSnap: JSON.parse(localStorage.getItem('gdin_snap_v4')),
        lsAncien: JSON.parse(localStorage.getItem('gdin_data_v3')),
        lsMeta: JSON.parse(localStorage.getItem('gdin_meta_v3')),
        idbSnap: await _idbGet('gdin_snap_v4'),
        idbAncien: await _idbGet('gdin_data_v3'),
        idbMeta: await _idbGet('gdin_meta_v3'),
      };
    });
    expect(etat.data).toEqual(records.map(r => ({ id: r.id_demande, rang: r.rang_ligne, origine: 'source', motifPresent: false })));
    expect(etat.lsSnap).toEqual({ schema: 2, rev: 100, records: nettoyes, meta });
    expect(etat.idbSnap).toEqual({ schema: 2, rev: 200, records: nettoyes, meta });
    expect(etat.lsAncien).toEqual(nettoyes);
    expect(etat.idbAncien).toEqual(nettoyes);
    expect(etat.lsMeta).toEqual(meta);
    expect(etat.idbMeta).toEqual(meta);

    await dismissLanding(page);
    async function telecharger(action) {
      const evenement = page.waitForEvent('download');
      await page.evaluate(action);
      const flux = await (await evenement).createReadStream();
      const morceaux = [];
      for await (const morceau of flux) morceaux.push(morceau);
      return Buffer.concat(morceaux).toString('utf8');
    }
    await page.evaluate(() => { document.getElementById('typeFilter').value = ''; });
    const csv = await telecharger(() => exportCSV());
    const lignes = csv.replace(/^﻿/, '').trimEnd().split(/\r?\n/).slice(3);   // 3 lignes de désignation du filtre, puis les colonnes
    expect(lignes[0].split(';')).not.toContain('motif');
    expect(lignes).toHaveLength(records.length + 1);
    expect(csv).not.toContain('MOTIF_PRIVE_TEST_');
  });

  test('quota localStorage dépassé : le nouveau jeu est celui rechargé', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerFichier(page);                           // ancienne base : 7 lignes, dans localStorage
    await page.evaluate(async () => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === 'gdin_snap_v4') throw new DOMException('quota', 'QuotaExceededError');
        return set.call(this, k, v);
      };
      const nouveau = DATA.concat(DATA.slice(0, 3).map((r, i) => ({ ...r, id_demande: 'N' + i })));
      const ok = await saveToStorage(nouveau, { filename: 'gros.xls', count: nouveau.length, years: ['2025'], date: 'x' });
      Storage.prototype.setItem = set;
      window.__ok = ok;
    });
    expect(await page.evaluate(() => window.__ok)).toBe(true);
    await page.reload();
    await page.waitForFunction(() => typeof window.switchTab === 'function' && dataSource === 'imported', { timeout: 15000 });
    expect(await nbLignes(page)).toBe(10);
  });

  test('échec total de la sauvegarde : l\'ancienne copie reste intacte', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerFichier(page);
    const ok = await page.evaluate(async () => {
      const set = Storage.prototype.setItem, open = indexedDB.open;
      Storage.prototype.setItem = function () { throw new DOMException('quota', 'QuotaExceededError'); };
      indexedDB.open = function () { throw new Error('refusé'); };
      const r = await saveToStorage([{ date_demande: '2025-01-01', cms: 'X' }], { filename: 'x', count: 1 });
      Storage.prototype.setItem = set; indexedDB.open = open;
      return r;
    });
    expect(ok).toBe(false);
    await page.reload();
    await page.waitForFunction(() => typeof window.switchTab === 'function' && dataSource === 'imported', { timeout: 15000 });
    expect(await nbLignes(page)).toBe(7);
  });

  test('réinitialisation : aucun état ancien, aucune restauration tardive', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerFichier(page);
    expect(await page.evaluate(() => ACTIONS_DATA.length)).toBeGreaterThan(0);
    await page.evaluate(async () => {
      saveToStorage(DATA, importMeta);                      // écriture encore en file
      await clearStorage();
      DATA = []; dataSource = 'embedded'; importMeta = null; deriveActionsFromData();
    });
    expect(await page.evaluate(() => ACTIONS_DATA.length)).toBe(0);
    expect(await page.evaluate(() => getActFiltered().length)).toBe(0);
    await page.reload();
    await page.waitForFunction(() => typeof window.switchTab === 'function', { timeout: 15000 });
    await page.waitForFunction(() => document.getElementById('import-banner').style.display === 'block', { timeout: 15000 });
    expect(await page.evaluate(() => dataSource)).toBe('embedded');
  });

  test('« réinitialiser et importer » ne reste pas armé après une erreur', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerFichier(page);
    await page.evaluate(() => {
      handleAutoImport(new File(['{}'], 'refuse.json', { type:'application/json' }), { reset:true });
    });
    await expect(page.locator('#import-error-msg')).toContainText('JSON');
    // Une ID inédite révèle un reset resté armé : il laisserait 1 ligne au lieu de 8.
    await importerRecords(page, [{ ...TEST_RECORDS[0], id_demande:'nouvelle-demande' }], 'suivant.xlsx');
    expect(await nbLignes(page)).toBe(8);
  });

  test('les JSON valides ou malformés sont refusés sans modifier la base ni le stockage', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerFichier(page);
    const avant = await page.evaluate(() => ({ data:JSON.stringify(DATA), snap:localStorage.getItem('gdin_snap_v4') }));
    for (const fichier of [
      { nom:'ancien.json', texte:JSON.stringify({ type:'gdin-data', version:'2', data:TEST_RECORDS }) },
      { nom:'malforme.JSON', texte:'{' },
    ]) {
      await page.evaluate(({ nom, texte }) => {
        handleAutoImport(new File([texte], nom, { type:'application/json' }));
      }, fichier);
      await expect(page.locator('#import-error-msg')).toContainText('JSON');
      expect(await page.evaluate(() => ({ data:JSON.stringify(DATA), snap:localStorage.getItem('gdin_snap_v4') }))).toEqual(avant);
    }
    expect(await page.evaluate(() => ({ importer:typeof importDataJSON, exporter:typeof exportDataJSON }))).toEqual({ importer:'undefined', exporter:'undefined' });
    await expect(page.locator('input[accept*=".json"], [onclick*="exportDataJSON"]')).toHaveCount(0);
  });

  test('un XLSX ne conserve aucune colonne nominative ni motif', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerRecords(page, [{
      ...TEST_RECORDS[0], nom_beneficiaire:'BENEFICIAIRE_PRIVE_TEST', telephone:'0600000000',
      email:'prive@example.invalid', observation:'OBSERVATION_PRIVEE_TEST', motif:'MOTIF_PRIVE_TEST',
    }], 'minimisation.xlsx');
    const champs = await page.evaluate(() => Object.keys(DATA[0]).join(','));
    expect(champs).not.toMatch(/nom_beneficiaire|telephone|email|observation|motif/);
    const stocke = await page.evaluate(() => localStorage.getItem('gdin_snap_v4'));
    expect(stocke).not.toMatch(/BENEFICIAIRE_PRIVE_TEST|0600000000|prive@example\.invalid|OBSERVATION_PRIVEE_TEST|MOTIF_PRIVE_TEST/);
  });
});

test.describe('Contenu importé hostile', () => {

  test('reste du texte dans tous les panneaux, les deux diaporamas et la fiabilité', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    const H = '<img src=x onerror="window.__xss=1"><svg onload="window.__xss=1">';
    const recs = [];
    for (let i = 0; i < 24; i++) {
      recs.push({
        date_demande: `2025-0${(i % 6) + 1}-1${i % 9}`, date_action: `2025-0${(i % 6) + 1}-2${i % 9}`,
        id_demande: String(300 + i), conum: i % 2 ? `Ana ${H}` : `Bob ${H}`,
        cms: `CMS Agen ${H}`, lieu_raw: H, structure: H, commune: `Agen ${H}`,
        themas: [`Thème ${H}`],
        // Un quart d'ateliers : sans type 'Atelier', renderHeatmapAteliers() sort
        // sur « Aucun atelier sur la période » et n'atteint jamais son innerHTML.
        // C'est ce qui a laissé passer l'injection par lieu_raw (AG-005, 27/10/2026).
        type_action: [i % 4 === 0 ? 'Atelier' : (i % 3 ? 'Accompagnement' : 'Prise de contact')],
        orienteur: `Orient ${H}`, motif: H, benef_connu: false, urgence: false,
        etat: i % 4 ? 'Réalisée' : `Autre ${H}`, date_planifiee: null, date_realisation: `2025-0${(i % 6) + 1}-2${i % 9}`,
      });
    }
    await importerRecords(page, recs, 'fichier <b>x</b>.xlsx');
    const resultat = await page.evaluate(async ({ H }) => {
      const erreurs = [];
      const garde = (f) => { try { f(); } catch (e) { erreurs.push(String(e.message || e)); } };
      for (const o of ['global', 'evolution', 'par-cms', 'par-conum', 'orienteurs', 'ateliers', 'rapport', 'fiabilite', 'etats', 'territoire', 'import']) {
        garde(() => { const b = document.querySelector(`[onclick*="'${o}'"]`); if (b) b.click(); });
      }
      garde(() => { document.getElementById('sel-rpt-conum').selectedIndex = 0; renderRapport(); });
      // Diapo global
      garde(() => startDiapo());
      for (let i = 0; i < DIAPO_SLIDES.length; i++) garde(() => diapoGoTo(i));
      garde(() => stopDiapo());
      // Diapo rapport
      // Un conseiller ET une structure réellement proposés : sinon startDiapoRapport()
      // sort sans rien afficher et le test valide du code vulnérable (bilan et bulle
      // « Thématiques », trouvés par l'audit Codex du 29/10/2026).
      garde(() => {
        const sc = document.getElementById('sel-rpt-conum'), sm = document.getElementById('sel-rpt-cms');
        sc.value = [...sc.options].map(o => o.value).filter(Boolean)[0];
        buildRptCmsChips(sc.value);
        sm.value = [...sm.options].map(o => o.value).filter(Boolean)[0];
        renderRapport();
        startDiapoRapport();
      });
      const diapoOuvert = drActive;
      for (let i = 0; i < DR_SLIDES.length; i++) {
        garde(() => drGoTo(i));
        garde(() => document.querySelectorAll('#dr-overlay .dr-q').forEach(q => q.click()));
      }
      // Les textes d'aide des « ? » sont écrits en HTML au clic : un nom du fichier
      // non échappé s'y exécutait (7 aides le 29/10/2026).
      const aides = Object.values(_drIns).filter(t => /<img|<svg/i.test(t)).length;
      return { erreurs, diapoOuvert, bilan: document.getElementById('rpt-bilan-text').innerHTML, xss: window.__xss === undefined ? null : window.__xss, aides,
        injectes: document.querySelectorAll('img[src="x"], svg[onload]').length };
    }, { H });
    expect(resultat.diapoOuvert, 'le Diapo rapport ne s\'est pas ouvert : le test ne vérifierait rien').toBe(true);
    expect(resultat.bilan, 'le bilan du Rapport doit être affiché pour être vérifié').toContain('Les thématiques principales');
    expect(resultat.bilan, 'du HTML injecté dans le bilan du Rapport').not.toMatch(/<img/i);
    expect(resultat.xss, 'un gestionnaire injecté s\'est exécuté').toBeNull();
    expect(resultat.injectes, 'des éléments injectés existent dans le DOM').toBe(0);
    expect(resultat.aides, 'des textes d\'aide « ? » contiennent du HTML injecté').toBe(0);
  });
});

// Politique de sécurité du contenu (AG-005, 27/10/2026). L'échappement empêche
// l'injection ; la CSP empêche la SORTIE si une injection revient un jour. C'est
// cette seconde ligne de défense que ce test verrouille : sans elle, une balise
// <img> suffit à exfiltrer, comme l'a démontré la reproduction de Codex.
test.describe('Politique de sécurité du contenu', () => {
  test('les destinations sont énumérées, et une destination tierce est refusée', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);

    const csp = await page.evaluate(() =>
      (document.querySelector('meta[http-equiv="Content-Security-Policy"]') || {}).content || '');
    expect(csp, 'aucune CSP dans le <head>').toBeTruthy();

    // Les deux directives qui bloquent l'exfiltration, et leur étanchéité.
    const dir = Object.fromEntries(csp.split(';').map(d => d.trim()).filter(Boolean)
      .map(d => { const [k, ...v] = d.split(/\s+/); return [k, v.join(' ')]; }));
    for (const k of ['default-src', 'img-src', 'connect-src']) {
      expect(dir[k], `directive ${k} absente`).toBeTruthy();
    }
    for (const k of ['img-src', 'connect-src']) {
      expect(dir[k], `${k} ne doit pas tout autoriser`).not.toMatch(/(^|\s)(\*|https:)(\s|$)/);
    }
    // Les deux services dont l'application a réellement besoin restent permis.
    expect(dir['img-src']).toContain('tile.openstreetmap.fr');
    expect(dir['connect-src']).toContain('geo.api.gouv.fr');

    // Contre-preuve : la requête vers un tiers n'est pas émise, elle est refusée.
    const refus = await page.evaluate(() => new Promise(res => {
      document.addEventListener('securitypolicyviolation', e => res(e.violatedDirective), { once: true });
      const i = new Image();
      i.src = 'https://tiers-non-autorise.invalid/p.png?fuite=1';
      setTimeout(() => res(null), 2000);
    }));
    expect(refus, 'la requête vers un tiers n\'a pas été refusée par la CSP').toBeTruthy();
  });
});

// Le Diapo Global plantait à son lancement : l'élément #diapo-overlay n'existait
// pas dans la page (constaté le 20/10/2026 en rejouant le parcours, aucun test
// ne le lançait). Et l'export PDF sortait la page « Fiabilité » vide.
test.describe('Diaporamas et PDF', () => {
  async function preparer(page) {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
  }
  test('le Diapo Global démarre et chaque diapositive a du contenu', async ({ page }) => {
    await preparer(page);
    const r = await page.evaluate(() => {
      const erreurs = [], vides = [];
      try { startDiapo(); } catch (e) { erreurs.push('start: ' + e.message); }
      for (let i = 0; i < DIAPO_SLIDES.length; i++) {
        try { diapoGoTo(i); } catch (e) { erreurs.push(DIAPO_SLIDES[i].id + ': ' + e.message); }
        const c = document.getElementById('diapo-content') || document.querySelector('[id^="diapo-"][class*="content"]');
        if (c && c.textContent.replace(/\s+/g, ' ').trim().length < 20) vides.push(DIAPO_SLIDES[i].id);
      }
      return { erreurs, vides, actif: document.getElementById('diapo-overlay').classList.contains('on') };
    });
    expect(r.erreurs).toEqual([]);
    expect(r.actif).toBe(true);
    expect(r.vides).toEqual([]);
  });

  test('le Diapo Rapport et son PDF : toutes les pages ont un contenu, Fiabilité comprise', async ({ page }) => {
    await preparer(page);
    const r = await page.evaluate(async () => {
      const conum = DATA[0].conum, cms = DATA[0].cms;
      document.getElementById('sel-rpt-conum').value = conum;
      document.getElementById('sel-rpt-cms').value = cms;
      startDiapoRapport();
      let pages = [];
      window.print = () => { pages = [...document.querySelectorAll('#dr-print-container .dr-print-page')].map(p => ({ txt: p.textContent.replace(/\s+/g, ' ').trim(), img: p.querySelectorAll('img,canvas').length })); };
      await exportDiapoPDF();
      return { titres: DR_SLIDES.map(s => s.id), pages };
    });
    expect(r.pages.length).toBe(r.titres.length);
    // Une page est vide si elle n'a ni texte au-delà de son en-tête ni graphique.
    r.pages.forEach((p, i) => expect(p.txt.length > 60 || p.img > 0, `page ${r.titres[i]} vide`).toBe(true));
    const fia = r.pages[r.titres.indexOf('fiabilite')].txt;
    expect(fia).toMatch(/Résultats des contrôles/);
    // AG-004 : un contrôle sans défaut détecté n'est pas une exactitude.
    expect(fia).not.toMatch(/Chiffres exacts/);
  });
});

// NombreAnime et quandVisible (28/10/2026). Le reste de la suite tourne en
// mouvement réduit ; ici on les rallume.
test.describe('Animations', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });
  // Combinaison conseiller × CMS la plus fournie : DATA[0] n'a pas de
  // conseiller, son rapport est vide et ne prouverait rien.
  async function preparer(page) {
    await loadFresh(page); await dismissLanding(page); await importerJeu(page);
    await page.evaluate(() => {
      window.choisirCombinaison = () => {
        const n = {};
        getFiltered().filter(r => r.conum && r.cms && r.cms !== "?").forEach(r => { const k = r.conum + '|' + r.cms; n[k] = (n[k] || 0) + 1; });
        const [conum, cms] = Object.entries(n).sort((a, b) => b[1] - a[1])[0][0].split('|');
        // La liste des CMS se remplit au choix du conseiller : sans cet appel,
        // la valeur posée sur le second <select> est ignorée et rien ne s'ouvre.
        document.getElementById('sel-rpt-conum').value = conum; onRptConumChange();
        document.getElementById('sel-rpt-cms').value = cms;
        if (document.getElementById('sel-rpt-cms').value !== cms) throw new Error('combinaison non sélectionnable');
      };
    });
  }
  async function exporterPages(page) {
    return page.evaluate(async () => {
      let pages = [];
      window.print = () => { pages = [...document.querySelectorAll('#dr-print-container .dr-print-page')].map(p => p.textContent.replace(/\s+/g, ' ').trim()); };
      await exportDiapoPDF();
      return pages;
    });
  }

  test('un KPI compte depuis 0 et finit exactement sur sa valeur', async ({ page }) => {
    await preparer(page);
    const r = await page.evaluate(() => new Promise(res => {
      choisirCombinaison();
      startDiapoRapport(); drGoTo(DR_SLIDES.findIndex(s => s.id === 'kpis'));
      // La préparation passe par un MutationObserver : elle arrive après ce script.
      queueMicrotask(() => {
        const el = [...document.querySelectorAll('#dr-content .nb-anime')].find(e => e._nbAnime && e._nbAnime.d.valeur > 2);
        if (!el) { res(null); return; }
        const vus = [], t0 = performance.now();
        const pas = () => { vus.push(el.textContent.trim()); if (performance.now() - t0 < 1500) requestAnimationFrame(pas); else res({ vus, final: el._nbAnime.final.trim() }); };
        pas();
      });
    }));
    expect(r, 'aucun KPI animé sur la diapositive Chiffres clés').not.toBeNull();
    expect(Number.parseFloat(r.final), 'KPI à 0 : le rapport choisi est vide').toBeGreaterThan(2);
    expect(new Set(r.vus).size, 'le KPI ne bouge pas').toBeGreaterThan(2);
    expect(r.vus[r.vus.length - 1]).toBe(r.final);
  });

  // AG-006 (Codex) : la mémoire, indexée par le seul emplacement, faisait
  // glisser « Accompagnements réalisés » depuis le nombre de « Réalisés » de la
  // diapositive précédente : 1125 % affichés avant 75 %. Et une image horodatée
  // avant le départ dépassait la valeur de départ. Toute valeur intermédiaire
  // doit rester entre le départ et l'arrivée.
  test('en changeant de diapositive, aucun chiffre intermédiaire hors de son trajet', async ({ page }) => {
    await preparer(page);
    const hors = await page.evaluate(() => new Promise(res => {
      choisirCombinaison(); startDiapoRapport();
      drGoTo(DR_SLIDES.findIndex(s => s.id === 'nonreal'));
      setTimeout(() => {
        drGoTo(DR_SLIDES.findIndex(s => s.id === 'bilan'));
        const vus = new Map(), t0 = performance.now();
        const pas = () => {
          document.querySelectorAll('#dr-content .nb-anime').forEach(el => {
            const a = el._nbAnime; if (!a) return;
            const v = decouperNombre(el.textContent.trim());
            if (!v) return;
            // Aucun indicateur de « Bilan » n'existe sur « Non réalisés » : tous
            // repartent de 0. Mesurer par rapport à a.de ne prouvait rien, le
            // mauvais départ servant lui-même de borne (contre-preuve du 28/10).
            if (a.de !== 0) vus.set(a.final + ' départ', a.final + ' part de ' + a.de);
            if (v.valeur < -0.5 || v.valeur > a.d.valeur + 0.5) vus.set(a.final, el.textContent.trim() + ' (attendu entre 0 et ' + a.d.valeur + ')');
          });
          if (performance.now() - t0 < 1000) requestAnimationFrame(pas); else res([...vus.values()]);
        };
        queueMicrotask(pas);
      }, 1200);
    }));
    expect(hors).toEqual([]);
  });

  // Retour sur un onglet : il est redessiné, et la mémoire faisait glisser
  // chaque KPI de sa valeur vers la même valeur — rien ne bougeait (constaté
  // par l'utilisateur le 28/10/2026). Revenu d'un onglet caché, il recompte.
  test('revenir sur un onglet refait compter ses KPI', async ({ page }) => {
    await preparer(page);
    const ouvrir = id => page.evaluate(id => document.querySelector(`[onclick*="'${id}'"]`).click(), id);
    await ouvrir('etats'); await page.waitForTimeout(1200);
    await ouvrir('global'); await page.waitForTimeout(1200);
    const r = await page.evaluate(() => new Promise(res => {
      document.querySelector(`[onclick*="'etats'"]`).click();
      const vus = [], t0 = performance.now();
      const pas = () => {
        const el = [...document.querySelectorAll('#act-kpi .kpi-value')].find(e => e._nbAnime && e._nbAnime.d.valeur > 2);
        if (el) vus.push(decouperNombre(el.textContent.trim()).valeur);
        if (performance.now() - t0 < 1200) requestAnimationFrame(pas);
        else res({ vus, final: el && el._nbAnime.d.valeur });
      };
      queueMicrotask(pas);
    }));
    expect(r.final, 'aucun KPI animé dans États').toBeGreaterThan(2);
    expect(Math.min(...r.vus), 'le KPI ne recompte pas au retour').toBeLessThan(r.final);
    expect(r.vus[r.vus.length - 1]).toBe(r.final);
  });

  // L'écran d'accueil recouvre la Vue globale sans la masquer pour
  // IntersectionObserver : le comptage se jouait derrière et était fini au clic
  // (signalé par l'utilisateur le 28/10/2026).
  test("fermer l'écran d'accueil fait compter les KPI de la Vue globale", async ({ page }) => {
    await preparer(page);
    await page.reload();
    await page.locator('.lo-btn').waitFor({ state: 'visible' });
    await page.waitForFunction(() => dataSource === 'imported' || DATA.length > 0);
    await page.waitForTimeout(1500);   // le comptage caché a le temps de finir
    const r = await page.evaluate(() => new Promise(res => {
      document.querySelector('.lo-btn').click();
      const vus = [], t0 = performance.now();
      const pas = () => {
        const el = document.querySelector('#kpi-global .kpi-value');
        vus.push(decouperNombre(el.textContent.trim()).valeur);
        if (performance.now() - t0 < 1100) requestAnimationFrame(pas); else res({ vus, final: el._nbAnime && el._nbAnime.d.valeur });
      };
      pas();
    }));
    expect(r.final).toBeGreaterThan(2);
    expect(r.vus[0], 'la valeur finale s\'affiche avant le comptage').toBeLessThan(r.final);
    expect(r.vus[r.vus.length - 1]).toBe(r.final);
  });

  // « Top 15 orienteurs » restait figé (signalé le 28/10/2026) : créé à
  // l'ouverture de l'onglet, il s'animait à taille nulle puis était
  // redimensionné sans animation. Mesure : la plus grande barre doit partir de 0.
  test('ouvrir un onglet fait pousser les barres de ses graphes', async ({ page }) => {
    await preparer(page);
    const ouvrir = id => page.evaluate(id => document.querySelector(`[onclick*="'${id}'"]`).click(), id);
    for (const passage of [1, 2]) {
      await ouvrir('global'); await page.waitForTimeout(800);
      const xs = await page.evaluate(() => new Promise(res => {
        document.querySelector(`[onclick*="'orienteurs'"]`).click();
        const xs = [], t0 = performance.now();
        const pas = () => {
          const c = charts['ch-ori-bar'];
          if (c && c.chartArea) { const m = c.getDatasetMeta(0).data; xs.push(m[m.length - 1].x - c.chartArea.left); }
          if (performance.now() - t0 < 1200) requestAnimationFrame(pas); else res(xs);
        };
        requestAnimationFrame(pas);
      }));
      const fin = xs[xs.length - 1];
      expect(fin, 'graphe vide').toBeGreaterThan(20);
      expect(Math.min(...xs), `passage ${passage} : la barre ne pousse pas`).toBeLessThan(fin / 4);
    }
  });

  // Les barres des listes (makeBarList) étaient vidées avec la transition
  // active : elles rétrécissaient de quelques pixels puis revenaient, sans
  // jamais partir de 0 (signalé le 28/10/2026, Par CMS). Largeur réelle mesurée.
  test('les barres des listes poussent depuis 0 à l\'ouverture de l\'onglet', async ({ page }) => {
    await preparer(page);
    for (const passage of [1, 2]) {
      await page.evaluate(() => document.querySelector(`[onclick*="'global'"]`).click());
      await page.waitForTimeout(1000);
      const ws = await page.evaluate(() => new Promise(res => {
        document.querySelector(`[onclick*="'par-cms'"]`).click();
        const ws = [], t0 = performance.now();
        const pas = () => {
          const f = document.querySelector('#bar-cms-thema .bar-fill');
          if (f) ws.push(f.getBoundingClientRect().width);
          if (performance.now() - t0 < 1200) requestAnimationFrame(pas); else res(ws);
        };
        requestAnimationFrame(pas);
      }));
      const fin = ws[ws.length - 1];
      expect(fin, 'liste vide').toBeGreaterThan(40);
      expect(Math.min(...ws), `passage ${passage} : la barre ne part pas de 0`).toBeLessThan(fin / 4);
    }
  });

  // Décalage des tuiles (28/10/2026) : chaque tuile entre après la précédente,
  // et toutes finissent visibles sur leur valeur.
  test('les tuiles KPI entrent l\'une après l\'autre', async ({ page }) => {
    await preparer(page);
    // Première visite : États calcule ses actions, ses tuiles valent encore 0.
    const ouvrir = id => page.evaluate(id => document.querySelector(`[onclick*="'${id}'"]`).click(), id);
    await ouvrir('etats'); await page.waitForTimeout(1200);
    await ouvrir('global'); await page.waitForTimeout(1200);
    const r = await page.evaluate(() => new Promise(res => {
      document.querySelector(`[onclick*="'etats'"]`).click();
      const vu = [], t0 = performance.now();
      const pas = () => {
        const t = performance.now() - t0;
        document.querySelectorAll('#act-kpi .kpi').forEach((k, i) => {
          if (vu[i] == null && +getComputedStyle(k).opacity > 0.5) vu[i] = t;
        });
        if (t < 1800) requestAnimationFrame(pas);
        else res({ vu, fin: [...document.querySelectorAll('#act-kpi .kpi')].map(k => +getComputedStyle(k).opacity) });
      };
      requestAnimationFrame(pas);
    }));
    expect(r.vu.length).toBeGreaterThan(2);
    for (let i = 1; i < r.vu.length; i++) expect(r.vu[i], `tuile ${i} pas après la ${i - 1}`).toBeGreaterThan(r.vu[i - 1]);
    expect(r.vu[r.vu.length - 1] - r.vu[0], 'aucun décalage').toBeGreaterThan(150);
    expect(r.fin.every(o => o === 1)).toBe(true);
    // Les tuiles à texte (« CN principal », « Thématique principale ») entraient
    // d'un coup (signalé le 28/10/2026) : sur Par CMS, toutes entrent à leur rang.
    await ouvrir('global'); await page.waitForTimeout(1200);
    const c = await page.evaluate(() => new Promise(res => {
      document.querySelector(`[onclick*="'par-cms'"]`).click();
      const vu = [], t0 = performance.now();
      const pas = () => {
        const t = performance.now() - t0;
        document.querySelectorAll('#kpi-cms .kpi').forEach((k, i) => {
          if (vu[i] == null && +getComputedStyle(k).opacity > 0.5) vu[i] = t;
        });
        if (t < 1800) requestAnimationFrame(pas);
        else res({ vu, texte: [...document.querySelectorAll('#kpi-cms .kpi .kpi-value')].map(v => !decouperNombre(v.textContent.trim())) });
      };
      requestAnimationFrame(pas);
    }));
    expect(c.texte.some(Boolean), 'aucune tuile à texte sur Par CMS').toBe(true);
    for (let i = 1; i < c.vu.length; i++) expect(c.vu[i], `Par CMS : tuile ${i} pas après la ${i - 1}`).toBeGreaterThan(c.vu[i - 1]);
  });

  // Heatmaps (28/10/2026) : les briques entrent en vague à l'arrivée à l'écran
  // et finissent TOUTES visibles ; une légende dit ce que veulent les couleurs.
  // Le risque est une brique restée à opacité 0 : le test le verrouille.
  test('les briques de la heatmap entrent en vague et finissent visibles', async ({ page }) => {
    await preparer(page);
    const r = await page.evaluate(() => new Promise(res => {
      const box = document.getElementById('heatmap-saison');
      window.scrollTo(0, 0);
      setTimeout(() => {
        box.scrollIntoView({ block: 'center' });
        const t0 = performance.now(), cachees = [];
        const pas = () => {
          const cs = [...box.querySelectorAll('td.hm-b')];
          cachees.push(cs.filter(c => +getComputedStyle(c).opacity < 0.5).length);
          if (performance.now() - t0 < 1800) requestAnimationFrame(pas);
          else res({ n: cs.length, cachees, legende: !!box.querySelector('.hm-legende'), bulle: !!box.querySelector('td.hm-b[data-tip]') });
        };
        requestAnimationFrame(pas);
      }, 300);
    }));
    expect(r.n, 'heatmap vide').toBeGreaterThan(5);
    expect(Math.max(...r.cachees), 'les briques n\'ont jamais été cachées : pas de vague').toBeGreaterThan(0);
    expect(r.cachees[r.cachees.length - 1], 'des briques restent invisibles').toBe(0);
    expect(r.legende).toBe(true);
    expect(r.bulle).toBe(true);
  });

  test('en mouvement réduit, aucun graphe ne s\'anime, même à sa création', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await preparer(page);
    // Chart.animator est interne à Chart.js 4.4 : seul moyen de savoir si une
    // animation tourne. Si la mise à jour de vendor/ le change, adapter ici.
    const enCours = await page.evaluate(() => {
      refreshAll();
      return [...Chart.animator._charts.values()].filter(a => a.running).length;
    });
    expect(enCours).toBe(0);
  });

  // Balayage du 28/10/2026 : sept blocs de chiffres écrits en style direct
  // (Par Conseiller, Rapport, Diapo Rapport) et un seuil « années » laissaient
  // des KPI immobiles, trouvés à l'œil un par un. Tout chiffre affiché en grand
  // (18 px et plus) qui se lit comme un nombre doit être pris en charge.
  test('tout grand chiffre des onglets et du Diapo Rapport est animé', async ({ page }) => {
    await preparer(page);
    const sonde = () => page.evaluate(() => {
      const SEL = '.kpi-value,.bs-val,.nb-anime,.bi-val', oublies = [];
      document.querySelectorAll('body *').forEach(el => {
        const rc = el.getBoundingClientRect(); if (!rc.width || !rc.height) return;
        const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join('').trim();
        if (!decouperNombre(own) || el.closest(SEL)) return;
        if (parseFloat(getComputedStyle(el).fontSize) >= 18) oublies.push(own + ' (' + ((el.closest('[id]') || {}).id || '') + ')');
      });
      return oublies;
    });
    const oublies = [];
    for (const o of ONGLETS) {
      await page.evaluate(id => { document.querySelector(`[onclick*="'${id}'"]`).click(); }, o);
      if (o === 'rapport') await page.evaluate(() => { choisirCombinaison(); renderRapport(); });
      oublies.push(...(await sonde()).map(x => o + ' : ' + x));
    }
    const n = await page.evaluate(() => { choisirCombinaison(); startDiapoRapport(); return DR_SLIDES.length; });
    for (let i = 0; i < n; i++) {
      await page.evaluate(i => drGoTo(i), i);
      oublies.push(...(await sonde()).map(x => 'diapo rapport ' + i + ' : ' + x));
    }
    expect(oublies).toEqual([]);
  });

  // Contre-preuve : sans la suspension pendant l'export, la page « Chiffres
  // clés » était copiée en plein comptage et le PDF portait des « 0 ».
  test("le PDF est identique avec et sans animation", async ({ page }) => {
    await preparer(page);
    await page.evaluate(() => { choisirCombinaison(); startDiapoRapport(); });
    const anime = await exporterPages(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const fixe = await exporterPages(page);
    expect(anime.length).toBeGreaterThan(0);
    expect(fixe.join(' '), 'aucun chiffre non nul exporté : la contre-preuve ne prouverait rien').toMatch(/[1-9]/);
    expect(anime).toEqual(fixe);
  });
});

// ── Cas relevés par la relecture de Codex du 29/10/2026 (AG-009) ─────────────
// Chacun rejoue un parcours qui avait échappé aux tests unitaires.
test.describe('AG-009 — cas relevés par la relecture', () => {
  const rec = (o) => ({
    id_demande: o.id, date_demande: o.date, date_action: o.date, type_action: ['Accompagnement'],
    lieu_raw: o.lieu, conum: o.conum, commune: 'Marmande', themas: ['Logement'],
    orienteur: o.ori || 'CAF', etat: 'Réalisée', date_realisation: o.date, ...o.plus,
  });

  test('sélecteur d\'année : un couple qui n\'a qu\'une année garde toujours sa coche visible', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    // Deux couples aux historiques différents : A seulement en 2025, B seulement en 2024.
    await importerRecords(page, [
      rec({ id: '1', date: '2025-03-10', lieu: 'Centre Médico-Social de Marmande', conum: 'NOM-A Prenom' }),
      rec({ id: '2', date: '2025-04-11', lieu: 'Centre Médico-Social de Marmande', conum: 'NOM-A Prenom' }),
      rec({ id: '3', date: '2025-05-12', lieu: 'Centre Médico-Social de Marmande', conum: 'NOM-A Prenom' }),
      rec({ id: '4', date: '2024-03-10', lieu: 'CMS Nérac', conum: 'NOM-B Prenom' }),
    ], 'deux-couples.xlsx');
    const ouverture = await page.evaluate(() => {
      document.getElementById('sel-rpt-conum').value = 'NOM-A Prenom'; onRptConumChange();
      document.getElementById('sel-rpt-cms').value = 'CMS Marmande';
      startDiapoRapport();
      return { actif: drActive, global: [...activeYears].sort(), couple: [...drYears].sort(),
        pastilles: [...document.querySelectorAll('#dr-year-chips span')].map(s => s.textContent.trim()) };
    });
    // Garde : le Diapo est bien ouvert sur le bon couple, les deux années globales sont cochées.
    expect(ouverture.actif).toBe(true);
    expect(ouverture.global).toEqual(['2024', '2025']);
    expect(ouverture.pastilles).toEqual(['✓ 2025']);
    expect(ouverture.couple).toEqual(['2024', '2025']);   // périmètre du CR, conservé
    // Cliquer l'unique coche visible ne la retire pas, et le bilan garde ses trois lignes.
    const apres = await page.evaluate(() => {
      drToggleYear('2025');
      return { couple: [...drYears].sort(), lignes: drData().length,
        pastilles: [...document.querySelectorAll('#dr-year-chips span')].map(s => s.textContent.trim()) };
    });
    expect(apres.couple).toEqual(['2024', '2025']);   // le clic sur la dernière année visible ne change rien
    expect(apres.lignes).toBe(3);
    expect(apres.pastilles).toEqual(['✓ 2025']);
  });

  test('même conseiller dans deux CMS, deux historiques : le Diapo s\'ouvre avec le périmètre du CR', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    // Trois accompagnements à Marmande en 2025, quatre à Nérac en 2024 : 3 / 7 = 43 %.
    await importerRecords(page, [
      rec({ id: '1', date: '2025-03-10', lieu: 'Centre Médico-Social de Marmande', conum: 'NOM-A Prenom' }),
      rec({ id: '2', date: '2025-04-11', lieu: 'Centre Médico-Social de Marmande', conum: 'NOM-A Prenom' }),
      rec({ id: '3', date: '2025-05-12', lieu: 'Centre Médico-Social de Marmande', conum: 'NOM-A Prenom' }),
      rec({ id: '4', date: '2024-03-10', lieu: 'CMS Nérac', conum: 'NOM-A Prenom' }),
      rec({ id: '5', date: '2024-04-10', lieu: 'CMS Nérac', conum: 'NOM-A Prenom' }),
      rec({ id: '6', date: '2024-05-10', lieu: 'CMS Nérac', conum: 'NOM-A Prenom' }),
      rec({ id: '7', date: '2024-06-10', lieu: 'CMS Nérac', conum: 'NOM-A Prenom' }),
    ], 'un-conseiller-deux-cms.xlsx');
    const vu = await page.evaluate(() => {
      document.getElementById('sel-rpt-conum').value = 'NOM-A Prenom'; onRptConumChange();
      document.getElementById('sel-rpt-cms').value = 'CMS Marmande';
      startDiapoRapport();
      const texte = id => { drGoTo(DR_SLIDES.findIndex(s => s.id === id)); return document.getElementById('dr-content').innerText.replace(/\s+/g, ' '); };
      return { actif: drActive, annees: [...drYears].sort(), kpis: texte('kpis'), comparaison: texte('comparaison') };
    });
    // Garde : Diapo ouvert, périmètre = années globales, pas de clic local.
    expect(vu.actif).toBe(true);
    expect(vu.annees).toEqual(['2024', '2025']);
    // La part d'activité et le rang portent sur les DEUX CMS du conseiller, comme le CR : 3 sur 7, rang 2 sur 2.
    expect(vu.kpis).toMatch(/43\s?% activité CN/);
    expect(vu.comparaison).toMatch(/2\s*\/\s*2/);
    expect(vu.comparaison).toMatch(/43\s?%/);
  });

  test('orienteurs d\'une ancienne base : un nom suivi d\'un espace garde ses détails (CMS, conseiller, thématique)', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerRecords(page, [
      rec({ id: '1', date: '2025-03-10', lieu: 'Centre Médico-Social de Marmande', conum: 'NOM-A Prenom', ori: 'Externe fictif' }),
      rec({ id: '2', date: '2025-04-11', lieu: 'Centre Médico-Social de Marmande', conum: 'NOM-A Prenom', ori: 'Externe fictif' }),
      rec({ id: '3', date: '2025-05-12', lieu: 'Centre Médico-Social de Marmande', conum: 'NOM-A Prenom', ori: 'Externe autre' }),
    ], 'ancienne-base.xlsx');
    // Une base enregistrée par une version antérieure garde des espaces que le parseur actuel retire.
    const tab = await page.evaluate(() => {
      DATA.filter(r => r.id_demande === '1' || r.id_demande === '2').forEach(r => { r.orienteur = 'Externe fictif '; });
      document.querySelector(`[onclick*="'orienteurs'"]`).click(); renderOrienteurs();
      const lignes = [...document.querySelectorAll('#tbl-ori tr')].map(tr => [...tr.cells].map(c => c.textContent.trim()));
      document.getElementById('sel-cms').value = 'CMS Marmande'; renderCms();
      const parCms = [...document.querySelectorAll('#tbl-cms-ori tr')].map(tr => [...tr.cells].map(c => c.textContent.trim()));
      return { lignes, parCms };
    });
    // Garde : les deux orienteurs sont bien affichés, l'effectif regroupé les deux graphies.
    const fictif = tab.lignes.find(l => l[0] === 'Externe fictif');
    expect(fictif, 'ligne « Externe fictif » absente de l\'onglet Orienteurs').toBeTruthy();
    expect(fictif[2]).toBe('2');
    // Les détails retrouvent les lignes des deux graphies : ni « — » pour le CMS, le conseiller, la thématique.
    expect(fictif[1]).toBe('CMS Marmande');
    expect(fictif[3]).toBe('NOM-A Prenom');
    expect(fictif[4]).toBe('Logement');
    const fictifCms = tab.parCms.find(l => l[1] === 'Externe fictif');
    expect(fictifCms, 'ligne « Externe fictif » absente du tableau Par CMS').toBeTruthy();
    expect(fictifCms[4]).toBe('NOM-A Prenom');
  });
});

test.describe('Contrôle guidé — imports fictifs', () => {
  test('garde les contacts et distingue les composantes de taux arrondis identiques', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    const lignes = Array.from({ length: 20 }, (_, k) => {
      const commun = { ...TEST_RECORDS[0], lieu_raw: 'Centre Médico-Social Agen Tapie', id_demande: `controle-${k}`, orienteur: 'Organisme fictif' };
      return [
        { ...commun, type_action: ['Prise de contact'], date_action: '2025-03-11', date_realisation: '2025-03-11' },
        { ...commun, type_action: ['Accompagnement'], date_action: '2025-03-12', date_realisation: '2025-03-12' },
      ];
    }).flat();
    await importerRecords(page, lignes, 'controle-fictif.xlsx');
    await page.locator('.sb-item[onclick*="fiabilite"]').click();
    await expect(page.locator('#panel-fiabilite')).toHaveClass(/active/);
    await expect(page.locator('#controle-perimetre')).toContainText('20 lignes');
    await page.getByLabel('Votre valeur (lignes)', { exact: true }).fill('19');
    await expect(page.locator('#controle-difference')).toContainText('+1 lignes');
    await page.getByLabel('Indicateur à contrôler', { exact: true }).selectOption('reactivite');
    await expect(page.locator('#controle-affiche')).toHaveText('100 %');
    await expect(page.locator('#controle-formule')).toContainText('20 / 20');
    await page.getByLabel('Votre numérateur', { exact: true }).fill('1');
    await page.getByLabel('Votre dénominateur', { exact: true }).fill('1');
    await expect(page.locator('#controle-difference')).toContainText('Différence du taux : 0 point');
    await expect(page.locator('#controle-difference')).toContainText('Différence du numérateur : +19 ; du dénominateur : +19');
    await page.locator('#typeFilter').selectOption('Prise de contact');
    await expect(page.locator('#controle-perimetre')).toContainText('Prise de contact');
    await expect(page.locator('#controle-perimetre')).toContainText('20 lignes');
    await expect(page.getByLabel('Votre numérateur', { exact: true })).toHaveValue('');
    await expect(page.locator('.controle-notice')).toContainText('ont été effacées');
    await expect(page.locator('#controle-affiche')).toHaveText('100 %');
  });

  test('reprend le couple du Rapport et efface les saisies après filtre, import et rechargement', async ({ page }) => {
    await loadFresh(page);
    await dismissLanding(page);
    const lignes = [{ ...TEST_RECORDS[0], lieu_raw: 'Centre Médico-Social Agen Tapie' }, TEST_RECORDS[1], TEST_RECORDS[2],
      { ...TEST_RECORDS[1], lieu_raw: 'Centre Médico-Social de Marmande', id_demande: 'controle-autre-cms', conum: TEST_RECORDS[0].conum }];
    await importerRecords(page, lignes, 'couple-fictif.xlsx');
    await page.locator('.sb-item[onclick*="rapport"]').click();
    await page.locator('#sel-rpt-conum').selectOption(TEST_RECORDS[0].conum);
    await page.locator('#rpt-cms-chips button').filter({ hasText: 'Agen' }).click();
    await expect(page.locator('#rpt-content')).toBeVisible();
    await page.locator('.sb-item[onclick*="fiabilite"]').click();
    await page.getByLabel('Écran dont vous contrôlez les chiffres', { exact: true }).selectOption('rapport');
    await expect(page.locator('#controle-perimetre')).toContainText(TEST_RECORDS[0].conum);
    await expect(page.locator('#controle-perimetre')).toContainText('CMS Agen Tapie');
    await page.getByLabel('Indicateur à contrôler', { exact: true }).selectOption('reactivite');
    await expect(page.locator('#controle-affiche')).toHaveText('Non publié (< 20 calculables)');
    await page.getByLabel('Indicateur à contrôler', { exact: true }).selectOption('part_conseiller');
    await expect(page.locator('#controle-affiche')).toHaveText('50 %');
    await expect(page.locator('#controle-formule')).toContainText('1 / 2');
    await page.getByLabel('Votre numérateur', { exact: true }).fill('1');
    await page.getByLabel('Votre dénominateur', { exact: true }).fill('2');
    await page.locator('#dFrom').fill('2025-04-01');
    await page.locator('#dFrom').dispatchEvent('change');
    await expect(page.locator('#fia-controle')).toContainText('Aucune ligne');
    await expect(page.locator('.controle-notice')).toContainText('ont été effacées');
    await page.locator('#dFrom').fill('2025-03-01');
    await page.locator('#dFrom').dispatchEvent('change');
    await expect(page.getByLabel('Votre numérateur', { exact: true })).toHaveValue('');
    await page.getByLabel('Votre numérateur', { exact: true }).fill('1');
    await page.getByLabel('Votre dénominateur', { exact: true }).fill('2');
    await importerRecords(page, [{ ...TEST_RECORDS[0], id_demande: 'controle-nouvelle-ligne' }], 'nouvel-import-fictif.xlsx');
    // L'import reconstruit les choix proposés du Rapport : repasser par ces
    // choix réels avant de vérifier les champs du même couple.
    await page.locator('.sb-item[onclick*="rapport"]').click();
    await page.locator('#sel-rpt-conum').selectOption(TEST_RECORDS[0].conum);
    await page.locator('#rpt-cms-chips button').filter({ hasText: 'Agen' }).click();
    await page.locator('.sb-item[onclick*="fiabilite"]').click();
    await page.getByLabel('Indicateur à contrôler', { exact: true }).selectOption('part_conseiller');
    await expect(page.getByLabel('Votre numérateur', { exact: true })).toHaveValue('');
    await page.getByLabel('Votre numérateur', { exact: true }).fill('2');
    await page.reload();
    await page.waitForFunction(() => typeof window.switchTab === 'function' && DATA.length > 0);
    if (await page.locator('.lo-btn').isVisible()) await dismissLanding(page);
    await page.locator('.sb-item[onclick*="fiabilite"]').click();
    await expect(page.locator('#controle-source')).toHaveValue('global');
    await expect(page.getByLabel('Votre valeur (lignes)', { exact: true })).toHaveValue('');
  });
});

// ── Reprise de bout en bout — jeu FICTIF ──────────────────────────────────────
// Chaîne : profil vierge → import XLSX → chiffres (Vue globale, CR, diapo
// Rapport) → rechargement → mêmes chiffres → second profil vierge sans fuite.
// Les attendus sont recomptés À LA MAIN sur le jeu ci-dessous (aucun appel à
// gdin-pure.js) et codés en dur. Tout est FICTIF : aucune donnée d'usager.
test.describe('Reprise de bout en bout — jeu FICTIF', () => {

  // L'import ne reconnaît un CMS que sous son libellé source complet (sinon « Autre structure »).
  const LIEU = { 'CMS Agen Montanou': 'Centre Médico-Social Agen Montanou', 'CMS Marmande': 'Centre Médico-Social de Marmande' };
  const R = (id, dem, act, type, cms, commune, conum, themas, orienteur, etat, real, benef, urgence) => ({
    id_demande: id, date_demande: dem, date_action: act, type_action: [type], cms, lieu_raw: LIEU[cms],
    commune, conum, themas, orienteur, etat, date_planifiee: dem, date_realisation: real,
    benef_connu: benef, urgence, motif: '',
  });
  const AC = 'Accompagnement', PC = 'Prise de contact';
  // 9 accompagnements (retenus par le filtre par défaut) + 2 prises de contact (écartées).
  const JEU_FICTIF = [
    R('F01', '2025-03-10', '2025-03-12', AC, 'CMS Agen Montanou', 'Agen', 'Fictif Alice', ['Numérique de base'], 'CAF', 'Réalisée', '2025-03-12', false, false),
    R('F02', '2025-03-17', '2025-03-21', AC, 'CMS Agen Montanou', 'Boé', 'Fictif Alice', ['Santé', 'Numérique de base'], 'Mairie', 'Réalisée', '2025-03-21', true, false),
    R('F03', '2025-06-02', '2025-06-09', AC, 'CMS Agen Montanou', 'Agen', 'Fictif Alice', ['Emploi'], 'CAF', 'Non réalisée', null, false, false),
    R('F04', '2025-09-15', '2025-09-16', AC, 'CMS Agen Montanou', 'Agen', 'Fictif Alice', ['Santé'], 'Mairie', 'Réalisée', '2025-09-19', false, false),
    R('F05', '2026-01-12', '2026-01-14', AC, 'CMS Agen Montanou', 'Boé', 'Fictif Alice', ['Emploi'], 'Pôle Emploi', 'Réalisée', '2026-01-14', true, false),
    R('F06', '2026-02-02', '2026-02-03', AC, 'CMS Marmande', 'Marmande', 'Fictif Alice', ['Santé'], 'CAF', 'Réalisée', '2026-02-03', false, false),
    R('F07', '2025-04-07', '2025-04-08', AC, 'CMS Marmande', 'Marmande', 'Fictif Bruno', ['Numérique de base'], 'Mairie', 'Réalisée', '2025-04-08', true, false),
    R('F08', '2025-11-03', '2025-11-05', AC, 'CMS Marmande', 'Tonneins', 'Fictif Bruno', ['Santé'], 'CAF', 'En attente', null, false, false),
    R('F09', '2026-03-09', '2026-03-13', AC, 'CMS Marmande', 'Marmande', 'Fictif Bruno', ['Emploi'], 'Pôle Emploi', 'Réalisée', '2026-03-13', false, false),
    R('F10', '2025-05-05', null, PC, 'CMS Agen Montanou', 'Agen', 'Fictif Alice', ['Emploi'], 'CAF', 'En attente', null, false, true),
    R('F11', '2026-04-06', null, PC, 'CMS Marmande', 'Marmande', 'Fictif Bruno', ['Santé'], 'Mairie', 'En attente', null, false, false),
  ];
  // Recomptage manuel (11 lignes, 9 accompagnements, 2 conseillers, 2 CMS) :
  //  - Santé : F02, F04, F06, F08 = 4 (dominante) ; Numérique 3 ; Emploi 3.
  //  - réalisées : F01 F02 F04 F05 F06 F07 F09 = 7 ; bénéficiaires connus : F02 F05 F07 = 3.
  //  - délai moyen Vue globale (jours ouvrés demande→action) : 2+4+5+1+2+1+1+2+4 = 22 / 9 = 2,4 → 2 j.
  //  - Alice × Montanou : F01..F05 = 5 sur 6 lignes d'Alice (83 %), orienteurs CAF/Mairie/Pôle Emploi = 3,
  //    communes Agen/Boé = 2, délai total (jours ouvrés demande→réalisation, réalisées) : (2+4+4+2)/4 = 3 j.
  const ATTENDU = {
    global: { 'Accompagnements': '9', 'Demandes distinctes': '9', 'Conseillers actifs': '2', 'Structures couvertes': '2',
      'Thématique dominante': 'Santé', 'Demandes réalisées': '7', 'Bénéficiaires connus': '3', 'Délai jusqu\'à l\'action': '2j' },
    rapport: { titre: 'Fictif Alice — CMS Agen Montanou', 'Accompagnements': '5', 'Orienteurs actifs': '3', 'Délai total': '3j', 'Communes couvertes': '2' },
    diapo: { 'Accompagnements': '5', 'Orienteurs actifs': '3', 'Communes': '2', 'Délai total': '3j' },
  };

  const lireGlobal = (page) => page.evaluate(() => {
    document.querySelector('.sb-item[onclick*="global"]').click();
    return Object.fromEntries([...document.querySelectorAll('#kpi-global .kpi, #kpi-global2 .kpi')]
      .map(k => [k.querySelector('.kpi-label').childNodes[0].textContent.trim(), k.querySelector('.kpi-value').textContent.trim()]));
  });
  async function lireRapport(page) {
    await page.locator('.sb-item[onclick*="rapport"]').click();
    await page.evaluate(() => { const s = document.getElementById('sel-rpt-conum'); s.value = 'Fictif Alice'; s.dispatchEvent(new Event('change')); });
    await page.waitForFunction(() => [...document.getElementById('sel-rpt-cms').options].some(o => o.value === 'CMS Agen Montanou'));
    await page.evaluate(() => { const s = document.getElementById('sel-rpt-cms'); s.value = 'CMS Agen Montanou'; s.dispatchEvent(new Event('change')); });
    await page.waitForFunction(() => document.getElementById('rpt-title').textContent.includes('CMS Agen Montanou'));
    return page.evaluate(() => ({ titre: document.getElementById('rpt-title').textContent.trim(),
      ...Object.fromEntries([...document.querySelectorAll('#kpi-rpt .kpi')]
        .map(k => [k.querySelector('.kpi-label').textContent.trim(), k.querySelector('.kpi-value').textContent.trim()])) }));
  }
  const lireDiapo = (page) => page.evaluate(() => {
    startDiapoRapport(); drGoTo(DR_SLIDES.findIndex(s => s.id === 'kpis'));
    return Object.fromEntries([...document.querySelectorAll('#dr-content .nb-anime')]
      .map(v => [v.nextElementSibling.textContent.trim(), v.textContent.trim()]));
  });
  // Les trois écrans, relus avec attente de l'état voulu (les compteurs s'animent, règle 55).
  async function verifierChiffres(page) {
    expect(await lireGlobal(page)).toMatchObject(ATTENDU.global);
    expect(await lireRapport(page)).toMatchObject(ATTENDU.rapport);
    await page.evaluate(() => { startDiapoRapport(); drGoTo(DR_SLIDES.findIndex(s => s.id === 'kpis')); });
    await expect.poll(() => lireDiapo(page), { timeout: 5000 }).toMatchObject(ATTENDU.diapo);
  }

  test('jeu FICTIF : profil vierge → import → chiffres → rechargement → second profil sans fuite', async ({ browser }) => {
    const opts = { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' };
    const ctxA = await browser.newContext(opts);
    const A = await ctxA.newPage();
    await loadFresh(A);
    expect(await A.evaluate(() => ({ source: dataSource, nb: DATA.length })), 'profil vierge : pas de données importées').toMatchObject({ source: expect.not.stringMatching(/^imported$/) });
    await dismissLanding(A);
    await importerRecords(A, JEU_FICTIF, 'jeu-fictif-reprise.xlsx');
    expect(await A.evaluate(() => DATA.length)).toBe(JEU_FICTIF.length);
    await verifierChiffres(A);

    // Rechargement : aucun réimport, mêmes chiffres sur les trois écrans.
    await A.reload();
    await A.waitForFunction(() => typeof DATA !== 'undefined' && dataSource === 'imported' && DATA.length === 11, null, { timeout: 15000 });
    await dismissLanding(A).catch(() => {});
    await verifierChiffres(A);

    // Second profil vierge, sans loadFresh (qui effacerait le stockage et masquerait une fuite).
    const ctxB = await browser.newContext(opts);
    const B = await ctxB.newPage();
    await B.goto(PAGE_URL);
    // Fin de boot : bannière démo (profil vierge) ou données importées (si une fuite existait).
    await B.waitForFunction(() => typeof window.switchTab === 'function' && (document.getElementById('import-banner')?.style.display === 'block' || dataSource === 'imported'), null, { timeout: 15000 });
    const fuite = await B.evaluate(async () => ({
      source: dataSource,
      conseillers: DATA.some(r => String(r.conum || '').includes('Fictif')),
      ls: JSON.stringify(localStorage).includes('Fictif'),
      idb: await new Promise(res => { const q = indexedDB.open('gdin_idb_v1'); q.onerror = () => res(false);
        q.onsuccess = () => { try { const tx = q.result.transaction(q.result.objectStoreNames, 'readonly'); const all = [];
          [...q.result.objectStoreNames].forEach(n => { const g = tx.objectStore(n).getAll(); g.onsuccess = () => all.push(g.result); });
          tx.oncomplete = () => res(JSON.stringify(all).includes('Fictif')); } catch (_) { res(false); } }; }),
    }));
    expect(fuite, 'le second profil vierge ne doit rien voir du premier').toEqual({ source: expect.not.stringMatching(/^imported$/), conseillers: false, ls: false, idb: false });
    expect(await A.evaluate(() => DATA.length), 'le premier profil garde ses données').toBe(JEU_FICTIF.length);
    await ctxA.close(); await ctxB.close();
  });

});

// ── Landing — date du fichier source (jeu FICTIF) ─────────────────────────────
test.describe('Landing — date du fichier source (jeu FICTIF)', () => {
  const texteLanding = (page) => page.evaluate(() => document.getElementById('lo-data').textContent);
  const LUNDI_27_11 = Date.UTC(2026, 10, 27, 10, 0);   // date de modification du fichier fictif
  const VENDREDI_20_11 = Date.UTC(2026, 10, 20, 10, 0);

  test('affiche la date de modification du fichier, la garde au rechargement et ne recule pas', async ({ page }) => {
    await loadFresh(page);
    expect(await texteLanding(page), 'données intégrées : aucune date de fichier').toBe('');
    await dismissLanding(page);
    await importerRecords(page, TEST_RECORDS, 'fictif-recent.xlsx', LUNDI_27_11);
    expect(await texteLanding(page)).toBe('Fichier source du 27/11/2026');

    await page.reload();
    await page.waitForFunction(() => typeof DATA !== 'undefined' && dataSource === 'imported' && DATA.length === 3, null, { timeout: 15000 });
    await expect(page.locator('#landing-overlay .lo-btn')).toBeVisible();
    expect(await texteLanding(page), 'après rechargement').toBe('Fichier source du 27/11/2026');
    await expect(page.locator('#lo-data')).toBeVisible();

    await dismissLanding(page);
    await importerRecords(page, [{ ...TEST_RECORDS[0], id_demande: 'F-ancien' }], 'fictif-ancien.xlsx', VENDREDI_20_11);
    expect(await texteLanding(page), 'un fichier plus ancien ne fait pas reculer la date').toBe('Fichier source du 27/11/2026');
  });

  test('sans date de fichier connue, la landing le dit : « Importé le » et jamais « Fichier source »', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerRecords(page, TEST_RECORDS, 'fictif-sans-date.xlsx', 1);   // lastModified 1 ms : valeur aberrante
    const t = await texteLanding(page);
    expect(t).toMatch(/^Importé le \d{2}\/\d{2}\/\d{4}$/);
    expect(t).not.toMatch(/Fichier source/);
  });
});

// ── Balayage tactile (téléphone, jeu FICTIF) ──────────────────────────────────
test.describe('Balayage tactile (jeu FICTIF)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  // Vrais événements tactiles (CDP) : un doigt qui part de (x1,y1) et arrive en (x2,y2).
  async function balayer(page, x1, y1, x2, y2, ms = 200) {
    const cdp = await page.context().newCDPSession(page);
    const pt = (x, y) => [{ x, y }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x1, y1) });
    for (let i = 1; i <= 5; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x1 + (x2 - x1) * i / 5, y1 + (y2 - y1) * i / 5) });
      await page.waitForTimeout(ms / 5);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(150);
  }
  const panelActif = (page) => page.evaluate(() => document.querySelector('.panel.active').id.replace('panel-', ''));
  const centre = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);

  test('les onglets suivent le doigt, sans boucler ni toucher à Import, et ignorent les faux gestes', async ({ page }) => {
    await loadFresh(page);
    // La landing est ouverte : le balayage est ignoré.
    await balayer(page, 300, 400, 100, 400);
    await dismissLanding(page);
    expect(await panelActif(page), 'landing ouverte : rien ne bouge').toBe('global');

    const k = await centre(page, '#kpi-global .kpi');
    await balayer(page, k.x + 80, k.y, k.x - 80, k.y);
    expect(await panelActif(page), 'gauche = onglet suivant').toBe('evolution');
    await balayer(page, k.x - 80, k.y, k.x + 80, k.y);
    expect(await panelActif(page), 'droite = onglet précédent').toBe('global');
    await balayer(page, k.x - 80, k.y, k.x + 80, k.y);
    expect(await panelActif(page), 'pas de bouclage au premier onglet').toBe('global');
    await balayer(page, k.x, k.y + 150, k.x - 40, k.y - 150);
    expect(await panelActif(page), 'geste vertical oblique : rien').toBe('global');
    await balayer(page, k.x + 20, k.y, k.x - 20, k.y);
    expect(await panelActif(page), 'geste trop court : rien').toBe('global');
    await balayer(page, k.x + 80, k.y, k.x - 80, k.y, 1500);
    expect(await panelActif(page), 'geste trop lent : rien').toBe('global');
    await page.evaluate(() => document.getElementById('ch-thema').scrollIntoView({ block: 'center' }));
    const g2 = await centre(page, '#ch-thema');
    await balayer(page, g2.x + 80, g2.y, g2.x - 80, g2.y);
    expect(await panelActif(page), 'début sur un graphe : ignoré sur les onglets').toBe('global');

    await page.evaluate(() => { document.querySelector('.sb-item[onclick*="fiabilite"]').click(); });
    const f = await centre(page, '#panel-fiabilite');
    await balayer(page, f.x + 80, 120, f.x - 80, 120);
    expect(await panelActif(page), 'après Fiabilité : jamais Import par balayage').toBe('fiabilite');
  });

  test('les deux diaporamas avancent et reculent au doigt, graphe compris', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerRecords(page);
    // Diapo Rapport
    await page.evaluate(() => {
      document.querySelector('.sb-item[onclick*="rapport"]').click();
      const sc = document.getElementById('sel-rpt-conum'); sc.value = DATA[0].conum; sc.dispatchEvent(new Event('change'));
    });
    await page.waitForFunction(() => document.getElementById('sel-rpt-cms').options.length > 1);
    await page.evaluate(() => {
      const sm = document.getElementById('sel-rpt-cms'); sm.value = DATA[0].cms; sm.dispatchEvent(new Event('change'));
      startDiapoRapport();
    });
    const compteur = () => page.locator('#dr-slide-counter').textContent();
    expect(await compteur()).toMatch(/^1 \/ \d+$/);
    const z = await centre(page, '#dr-content');
    await balayer(page, z.x + 80, z.y, z.x - 80, z.y);
    expect(await compteur(), 'gauche = diapo suivante').toMatch(/^2 \//);
    await balayer(page, z.x - 80, z.y, z.x + 80, z.y);
    expect(await compteur(), 'droite = diapo précédente').toMatch(/^1 \//);
    await balayer(page, z.x - 80, z.y, z.x + 80, z.y);
    expect(await compteur(), 'pas de recul avant la première').toMatch(/^1 \//);
    await page.evaluate(() => drGoTo(DR_SLIDES.findIndex(s => s.id === 'evolution')));
    await page.waitForFunction(() => document.querySelector('#dr-content canvas'));
    const cv = await centre(page, '#dr-content canvas');
    await balayer(page, cv.x + 80, cv.y, cv.x - 80, cv.y);
    expect(await page.evaluate(() => DR_SLIDES[drIdx].id), 'un graphe de diaporama laisse passer le balayage').not.toBe('evolution');
    await page.evaluate(() => { drActive = false; document.getElementById('dr-overlay').style.display = 'none'; });
    // Diapo Global
    await page.evaluate(() => { document.querySelector('.sb-item[onclick*="global"]').click(); startDiapo(); });
    const i0 = await page.evaluate(() => diapoIdx);
    await balayer(page, 300, 420, 100, 420);
    expect(await page.evaluate(() => diapoIdx), 'Diapo Global : gauche = suivante').toBe(i0 + 1);
    await balayer(page, 100, 420, 300, 420);
    expect(await page.evaluate(() => diapoIdx), 'Diapo Global : droite = précédente').toBe(i0);
  });
});

// ── Export CSV — désignation du filtre (jeu FICTIF) ───────────────────────────
test.describe('Export CSV — désignation du filtre (jeu FICTIF)', () => {
  async function exporter(page) {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.btn-csv').click()]);
    const flux = await dl.createReadStream(); const morceaux = [];
    for await (const m of flux) morceaux.push(m);
    const lignes = Buffer.concat(morceaux).toString('utf8').replace(/^﻿/, '').trimEnd().split(/\r?\n/);
    return { nom: dl.suggestedFilename(), tete: lignes.slice(0, 3).map(l => l.replace(/^"|"$/g, '')), colonnes: lignes[3], nb: lignes.length - 4 };
  }

  test('le CSV dit son filtre et la part de la base, dans son nom et ses 3 premières lignes', async ({ page }) => {
    await loadFresh(page); await dismissLanding(page);
    await importerRecords(page);   // 3 lignes fictives dont 2 accompagnements
    let e = await exporter(page);
    expect(e.tete[0]).toMatch(/^Export GDIN du \d{2}\/\d{2}\/\d{4} — filtre appliqué : type = Accompagnement · années = toutes · période du \d{2}\/\d{2}\/\d{4} au \d{2}\/\d{2}\/\d{4} · structure = toutes$/);
    expect(e.tete[1]).toBe('2 lignes exportées sur 3 en base (une partie de la base)');
    expect(e.tete[2]).toMatch(/^Fichier source du \d{2}\/\d{2}\/\d{4}$/);
    expect(e.colonnes).toBe("Date demande;Date action;Conseiller;CMS;Commune;Thématiques;Type d'action;Orienteur");
    expect(e.nb).toBe(2);
    expect(e.nom).toMatch(/^GDIN_export_Accompagnement_toutes-annees_du-\d{2}-\d{2}-\d{4}_au-\d{2}-\d{2}-\d{4}\.csv$/);

    await page.evaluate(() => { document.getElementById('typeFilter').value = ''; refreshAll(); });
    e = await exporter(page);
    expect(e.tete[0]).toContain('type = tous types');
    expect(e.tete[1]).toBe('3 lignes exportées sur 3 en base (toute la base)');
    expect(e.nb).toBe(3);
    expect(e.nom).toMatch(/^GDIN_export_tous-types_toutes-annees_/);
  });
});

// ── Vue « CMS seulement » (AG-011, 24/12/2026) ────────────────────────
// Données fictives ; l'import passe par la vraie voie (fichier XLSX → handleAutoImport).
test.describe('Vue CMS seulement (?vue=cms)', () => {
  const NOMS = ['Dupont Jean', 'Martin Lucie'];
  const RECS = [...TEST_RECORDS, { ...TEST_RECORDS[0], id_demande: '004', orienteur: 'Martin Lucie', date_demande: '2025-06-02', date_action: '2025-06-03' }];
  const URL_CMS = PAGE_URL + (PAGE_URL.includes('?') ? '&' : '?') + 'm=c47-k7q2x';

  test('aucun nom de conseiller en base ni à l\'écran, base complète intacte, seul « Par CMS » reste', async ({ page }) => {
    // 1. Vue complète : une base avec les noms existe déjà dans ce navigateur.
    await loadFresh(page); await dismissLanding(page); await importerRecords(page, RECS);
    const baseComplete = await page.evaluate(() => localStorage.getItem('gdin_snap_v4'));
    expect(baseComplete).toContain('Dupont Jean');

    // 2. Vue CMS dans le même navigateur : même import, base séparée.
    await page.goto(URL_CMS);
    await page.waitForFunction(() => typeof window.switchTab === 'function', { timeout: 15000 });
    await page.waitForFunction(() => document.body.classList.contains('vue-cms'));
    await page.waitForFunction(() => { const b = document.getElementById('import-banner'); return b && b.style.display === 'block'; }, { timeout: 15000 });
    await dismissLanding(page);
    await importerRecords(page, RECS, 'cms.xlsx');

    const etat = await page.evaluate(() => ({
      cle: Object.keys(localStorage).filter(k => /gdin/.test(k)).sort(),
      cms: localStorage.getItem('gdin_cms_snap_v1') || '',
      complete: localStorage.getItem('gdin_snap_v4'),
      n: DATA.length,
      orienteurs: orienteursExternes(DATA, ORI_EXCL).map(x => x.join(':')).join('|'),
    }));
    expect(etat.cle).toContain('gdin_cms_snap_v1');
    for (const nom of NOMS) expect(etat.cms).not.toContain(nom);
    expect(etat.complete).toBe(baseComplete);                // aucune écriture dans la base complète
    expect(etat.n).toBe(RECS.length);
    expect(etat.orienteurs).toBe('CAF:1|Mairie:1|Pôle Emploi:1'); // « Martin Lucie » (conseillère) reste exclue

    // 3. Seul « Par CMS » (et Import) reste : les autres onglets sont masqués et redirigent vers lui.
    for (const id of ['global', 'evolution', 'orienteurs', 'territoire', 'ateliers', 'etats', 'par-conum', 'rapport', 'fiabilite']) {
      await expect(page.locator(`.tab[onclick*="switchTab('${id}'"]`).first(), id).toBeHidden();
      await page.evaluate((id) => switchTab(id, null), id);
      expect(await page.evaluate(() => document.querySelector('.panel.active').id), id).toBe('panel-par-cms');
    }
    await expect(page.locator('.tab[onclick*="switchTab(\'par-cms\'"]').first()).toBeVisible();
    const texte = await page.evaluate(() => document.querySelector('.panel.active').innerText);
    for (const nom of NOMS) expect(texte).not.toContain(nom);
    expect(texte).not.toMatch(/ORIENTEURS ACTIFS|TOP ORIENTEURS/i);          // ni la tuile ni la carte nominatives des orienteurs
    expect(texte).toMatch(/ACCOMPAGNEMENTS/i);                                // la page est bien chargée (garde)
    // 4. La vue complète, rechargée sans paramètre, retrouve ses noms.
    await page.goto(PAGE_URL);
    await page.waitForFunction(() => typeof window.switchTab === 'function', { timeout: 15000 });
    await page.waitForFunction(() => dataSource === 'imported', { timeout: 15000 });
    expect(await page.evaluate(() => JSON.stringify(DATA).includes('Dupont Jean'))).toBe(true);
  });

  test('lien par CMS (&c=) : les autres CMS ne sont jamais enregistrés, aucun nom de conseiller', async ({ page }) => {
    await page.goto(URL_CMS + '&c=marmande');
    await page.waitForFunction(() => document.body.classList.contains('vue-cms'));
    await dismissLanding(page);
    await importerRecords(page, RECS, 'cms.xlsx');
    const e = await page.evaluate(() => ({
      n: DATA.length,
      lieux: [...new Set(DATA.map(r => r.lieu_raw))].join('|'),
      stock: Object.keys(localStorage).filter(k => /gdin/.test(k)).map(k => localStorage.getItem(k)).join(''),
      cles: Object.keys(localStorage).filter(k => /gdin_cms_snap/.test(k)),
    }));
    expect(e.n).toBe(1);
    expect(e.lieux).toBe('CMS Marmande');
    expect(e.stock).not.toContain('CMS Agen');
    for (const nom of NOMS) expect(e.stock).not.toContain(nom);
    expect(e.cles).toEqual(['gdin_cms_snap_v1_marmande']);
  });
});
