/**
 * Garde-fou sur le déploiement.
 *
 * Le cache-busting est appliqué par .github/workflows/deploy.yml, qui ajoute
 * ?v=<sha> aux URLs locales d'index.html au moment du déploiement. Si le
 * <head> est réécrit dans une forme que son expression ne reconnaît plus, le
 * sed ne remplace plus rien — sans erreur, sans alerte — et les navigateurs
 * repartent sur l'ancien gdin-pure.js après chaque correctif.
 *
 * Ces tests reproduisent la transformation et vérifient qu'elle mord encore.
 */
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');

const HTML = fs.readFileSync(require('path').join(__dirname, 'index.html'), 'utf8');
const WORKFLOW = fs.readFileSync(require('path').join(__dirname, '.github/workflows/deploy.yml'), 'utf8');

// Même expression que le workflow.
const MOTIF = /(<(?:script src|link rel="stylesheet" href)="(?:gdin-pure\.js|vendor\/[^"?]+))"/g;

describe('cache-busting au déploiement', () => {
  it('le head expose les assets locaux dans la forme attendue', () => {
    const trouves = HTML.match(MOTIF) || [];
    assert.ok(trouves.length >= 6, `attendu au moins 6 assets locaux, trouvé ${trouves.length}`);
  });

  it('gdin-pure.js est couvert — c\'est le fichier qui change le plus souvent', () => {
    assert.match(HTML, /<script src="gdin-pure\.js"><\/script>/);
  });

  it('la transformation ajoute bien une version à chaque asset', () => {
    const apres = HTML.replace(MOTIF, '$1?v=test123"');
    const versionnes = (apres.match(/\?v=test123"/g) || []).length;
    assert.equal(versionnes, (HTML.match(MOTIF) || []).length);
  });

  it('elle ne touche à rien d\'autre', () => {
    const apres = HTML.replace(MOTIF, '$1?v=test123"');
    assert.equal(apres.replace(/\?v=test123/g, ''), HTML);
  });

  it('le fichier source reste sans version figée', () => {
    // La version vient du déploiement. Une version écrite en dur ne serait
    // jamais incrémentée et le cache-busting serait illusoire.
    assert.doesNotMatch(HTML, /(?:gdin-pure\.js|vendor\/[^"]+)\?v=/);
  });

  it('le workflow injecte toujours la version avant de publier', () => {
    assert.match(WORKFLOW, /GITHUB_SHA::7/);
    assert.match(WORKFLOW, /TZ=Europe\/Paris git show -s --format=%cd --date=format-local:%Y-%m-%d/, 'la date de mise à jour est la date civile Paris du commit');
    assert.match(WORKFLOW, /inject-version\.js index\.html "\$\{GITHUB_SHA\}" "\$DATE_MAJ"/);
    assert.ok(
      WORKFLOW.indexOf('Injecter la version') < WORKFLOW.indexOf('upload-pages-artifact'),
      'l\'injection doit précéder la publication',
    );
  });
});

describe('copie de la vue CMS dans un sous-dossier (24/12/2026)', () => {
  const DOSSIER = 'w8k3p7';
  it('le workflow et index.html désignent le même sous-dossier', () => {
    assert.ok(WORKFLOW.includes('mkdir ' + DOSSIER), 'le workflow ne crée pas le dossier');
    assert.ok(HTML.includes("'/" + DOSSIER + "/'"), "index.html ne reconnaît pas le dossier");
  });
  it('la copie repointe les 6 assets vers le dossier parent, sans rien casser d\'autre', () => {
    const motif = /(<(?:script src|link rel="stylesheet" href)=")(gdin-pure\.js|vendor\/)/g;
    const copie = HTML.replace(motif, '$1../$2');
    assert.equal((copie.match(/(?:src|href)="\.\.\/(?:gdin-pure\.js|vendor\/)/g) || []).length, (HTML.match(motif) || []).length);
    assert.ok((HTML.match(motif) || []).length >= 6);
    assert.equal(copie.replace(/\.\.\//g, ''), HTML.replace(/\.\.\//g, ''));
  });
});
