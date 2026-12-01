#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

// Même fabrication pour Pages et pour le ZIP ; aucune lecture réseau au démarrage.
// `dateMaj` (AAAA-MM-JJ, date civile Paris du commit du code affiché) est facultative :
// sans elle la page reste telle quelle ; avec elle, l'emplacement data-gdin-maj est
// obligatoire et reçoit « Site mis à jour le JJ/MM/AAAA ».
function injecterVersion(html, numero, revision, dateMaj) {
  if (!/^\d+(?:\.\d+){1,2}$/.test(numero)) throw new Error('Numéro de paquet invalide');
  if (!/^[a-f0-9]{7,40}$/.test(revision)) throw new Error('Identifiant de code invalide');
  const marqueur = /(<(?:span|div)\b[^>]*\bdata-gdin-version\b[^>]*>)[^<]*(<\/(?:span|div)>)/g;
  const emplacements = [...html.matchAll(marqueur)].length;
  if (emplacements !== 2) throw new Error(`Deux emplacements de version attendus, trouvé ${emplacements}`);
  const avecVersion = html.replace(marqueur, `$1V${numero} · code ${revision.slice(0, 7)}$2`);
  if (dateMaj === undefined) return avecVersion;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateMaj);
  const d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (!d || d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) throw new Error('Date de mise à jour invalide');
  const marqueurDate = /(<(?:span|div)\b[^>]*\bdata-gdin-maj\b[^>]*>)[^<]*(<\/(?:span|div)>)/g;
  const emplacementsDate = [...avecVersion.matchAll(marqueurDate)].length;
  if (emplacementsDate !== 1) throw new Error(`Un emplacement de date attendu, trouvé ${emplacementsDate}`);
  return avecVersion.replace(marqueurDate, `$1Site mis à jour le ${m[3]}/${m[2]}/${m[1]}$2`);
}

if (require.main === module) {
  try {
    const [fichier, revision, dateMaj] = process.argv.slice(2);
    if (!fichier || !revision) throw new Error('Usage : node scripts/inject-version.js index.html <commit> [AAAA-MM-JJ]');
    const numero = fs.readFileSync(path.join(__dirname, '../distribution/VERSION.txt'), 'utf8').trim();
    const html = fs.readFileSync(fichier, 'utf8');
    fs.writeFileSync(fichier, injecterVersion(html, numero, revision, dateMaj));
  } catch (erreur) {
    process.stderr.write(`${erreur.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = { injecterVersion };
