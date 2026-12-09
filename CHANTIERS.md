# Chantiers — GDINV2

État au **09/12/2026**, application `188f095` (V1.13). ZIP V1.13 remis sur GO (V1.12 + tuile « Délai jusqu'à l'action »
et bulles d'explication des délais) ; dépôt dans le dossier partagé non déclaré. AG-010 clos le 22/11/2026 sur décision de l'utilisateur. Landing, date du fichier, balayage : « Décisions à ne pas défaire ».
Les mesures antérieures restent datées de leur relevé. Historique : `git log -p CHANTIERS.md`.

**À faire en premier, dans cet ordre** (passation du 29/10/2026, changement de
session et de compte) :
1. **Livraison au cloud du CD47 / dossier partagé** (règle dans `CLAUDE.md`, état dans `GDINV2-BACKUP/INVENTAIRE.md`, à
   tenir à jour). **V1.13** (ZIP du 09/12/2026, `188f095`) remplace V1.12 (V1.7, écartée, n'a jamais dû être déposée) ;
   **dépôt non déclaré**. Dernier état déclaré : V1.4 (`8b135f6`) et consigne V0.3 déposées (*déclaré*
   les 29 et 30/10, non vérifié). **Pas déclaré** : suppression de la V1.3 et des zips
   `GDIN_2026-10-29.zip` ; synthèse et note V3 du 29/10 à mettre à la place de celles du 28/10 (espace
   DSI, **après relecture**) ; dossier DSI non ouvert aux agents à vérifier. Puis prévenir les agents
   (retélécharger, extraire au même endroit, Ctrl+F5).
2. **Trancher l'origine partagée** (« À trancher ») : fermer la version en ligne
   (recommandé, voulu par le DSI) ou autre domaine ; **choix de l'utilisateur**.
3. **À valider par l'utilisateur** : registre RGPD GDINV2 V0.2 (avec le DPO) ;
   registre de sécurité V0.9 d'`ateliers-backups` (relire la ligne sur NextStep et
   NEWGEN, « état réel non vérifié »).
4. **AG-004, AG-008, AG-009 clos le 30/10/2026 avec réserves** (résumé dans
   « Blocs tranchés » d'`AGORA.md`). **À faire avant toute diffusion aux élus** :
   relever d'autres couples (d'abord ceux à forte part déduite), contrôle de
   l'export réel dans l'application de l'utilisateur (chiffres seuls communiqués à Codex), retrouver les 12 lignes de l'ancien écart 412/400, lever l'écart
   37/35 des graphies de communes (`scripts/diag-communes.js` sur la colonne brute).
   Procédure : `GDINV2-BACKUP/releves/GDIN_Procedure-controle-chiffres_V0.1_2026-10-29.docx`.
   Aucun autre couple n'est « vérifié » ; la macro ne vaut pas validation indépendante.
5. **AG-007 clos le 29/10/2026** (livraison `719fd2d` + consigne V0.3 déposées,
   *déclaré*). Reste à mesurer l'effet des doublons sur ton export :
   `npm run audit -- export.xls`, avant le tableau d'AG-004.


**Ne pas refaire** : un audit Codex sur AG-003 (clos), la mise à jour SheetJS (0.20.3).

Règles permanentes, et pourquoi ce fichier ne se supprime pas : `CLAUDE.md`.

## Comment reprendre

```bash
npm test                      # 377 tests unitaires · 105 e2e (npx playwright test), comptés le 02/12/2026
npm run audit -- export.xls [--suivi ../suivi.json]   # parcours réel : lues, exclues, retenues, fusionnées, réimport
```

L'export réel reste sur le poste de l'utilisateur : ne pas le demander ni le
lire (AGENTS, règle 59). Les diagnostics s'y exécutent ; seuls les agrégats sont
communiqués. **Seul son dernier export fait foi** ; pas de comparaison avec un ancien fichier. Référence de septembre 2026 (relevé du 20/10/2026 ; l'export du 02/12/2026 n'est pas mesuré,
`npm run audit` le fera) : 24 410 lignes, 4 184 exclues (cycle Pass), 20 226 retenues, 7 271 demandes
distinctes, **20 226 en base après fusion** (19 290 avant le 20/10/2026 : 76
demandes perdues par l'ancienne clé), 5 478 participations d'atelier pour 596
séances (mesuré le 20/10/2026, `audit-export.js`).

## Chantiers ouverts

- **CHANGEMENT DE DIFFUSION (27/10/2026, demande du DSI) : deux modes, aucun n'est un serveur web.**
  Dépôt sur le **cloud du CD47 (Nextcloud : stockage de fichiers, pas un hébergement web)** et/ou
  téléchargement puis exécution depuis le disque ; GitHub Pages a vocation à ne plus être la voie.
  - **`index.html` ne s'ouvre pas depuis le cloud** (testé le 28/10/2026) : télécharger, **extraire le
    ZIP** (sinon six `ERR_FILE_NOT_FOUND`, 27/10/2026), ouvrir depuis le disque, **Ctrl+F5** à chaque
    mise à jour. Le `?v=<sha>` n'a plus d'objet : revoir `deploy.yml` et `deploy.test.js` ensemble le
    jour où Pages est abandonné.
  - **Depuis le 02/12/2026 (déclaré, non vérifié) : dossier partagé du réseau interne, plus le cloud.**
    Les agents ouvrent `index.html` directement depuis le dossier (déclaré). Textes agents (`LISEZ-MOI`,
    `A-LIRE`) corrigés le 02/12/2026, dans le ZIP V1.10. À vérifier : version installée, carte
    (tuiles et `geo.api.gouv.fr` peut-être filtrés).
  - **Pas testé** : dossier synchronisé par le client Nextcloud (*supposé* : « Toujours disponible
    localement » requis) ; client non installé chez l'utilisateur, dépend du DSI.
  - **Risque du drive** : un espace partagé diffuse ce qu'on y dépose. **Il porte l'application, jamais
    les données** (fichier source, CSV détaillé, ancien export JSON).
  - **Constaté** : `geo.api.gouv.fr` et les tuiles fonctionnent en `file://` ; la CSP est la seule
    protection embarquée ; clé USB : 1,9 Mo, données dans le navigateur du poste.

- **AG-004 — correctifs du 22/10/2026 (`6b77162`), recomptage à poursuivre.** Un couple recompté
  et relu le 29/10/2026 (relevé et macro dans `GDINV2-BACKUP/releves/`, jamais ce dépôt public) ;
  d'autres couples et l'audit Codex restent (voir « À faire » 4). L'utilisateur veut être guidé
  pas à pas (il ne transmet que des nombres et noms de colonnes). Le tableau recompté est la
  seule preuve d'exactitude ; les correctifs n'en sont pas une.

- **AG-002 clos le 29/10/2026** (volets B et C abandonnés, sans réponse du
  référent archives ni du DPO ; voir « Blocs tranchés » de `AGORA.md`). Reste
  une cause **non vérifiée** : les écarts constatés sur l'export (7 881 → 8 313 à
  période identique), à voir avec le tableau d'AG-004.
- **À trancher par l'utilisateur** (ne pas décider seul) :
  - **Unité du délai total du Rapport (AG-010, réponse de Claude)** : le KPI utilise
    les jours ouvrés des actions, puis un repli calendaire. Aucun changement du CR
    dans ces trois pistes ; le nouveau contrôle garde les jours ouvrés et signale
    l'indisponibilité plutôt que recopier ce repli. Clôture de cette réserve : choix
    explicite d'une définition du CR et contrôle fictif couvrant un week-end.
    Constaté le 01/12/2026 (jeu fictif) : Vue globale = jours ouvrés demande→action ; CR et
    diapo = jours ouvrés demande→réalisation ; les deux ne se comparent pas.
  - **Origine partagée (audit Codex, 29/10/2026)** : GDINV2 est servi sous
    `maswaddpt47-cmyk.github.io`, comme d'autres applications (planification :
    jeton de session et préférences). Un code exécuté dans GDINV2 peut lire
    leur `localStorage` ; la CSP ne l'empêche pas (confirmé sur pages
    fictives, état réel non vérifié). Options : fermer la version en ligne au
    profit de la copie téléchargée (décision 4 de la synthèse DSI), ou un autre
    domaine. Une copie ouverte depuis le disque n'a pas cette origine (*supposé*).
  - **103 lignes strictement identiques** sur tous les champs conservés (hors
    ateliers, mesuré le 20/10/2026) : gardées et signalées par le panneau
    qualité ; un doublon de saisie ou deux séances le même jour, la source ne
    permet pas de le dire.
  - **Taux de demandes closes** : le taux affiché est un taux d'*accompagnements*
    réalisés (lignes). Un taux par demande demande une règle pour les demandes
    à plusieurs actions.
- **Validé sur poste le 02/12/2026** (parcours guidé) : mention de révisabilité, tableau États à 9
  colonnes, « Autres structures », libellé de réactivité, Diapo rapport V1.8 (14 px, textes presque
  blancs, graphe CMS lisible). Les « badges » de l'ancienne note de septembre n'ont pas été contrôlés
  (sens perdu) : à retirer. **Bases déjà présentes** : conservées, marquées `base_heritee`, mais
  incomplètes ; reconstruction fiable = « Réinitialiser et importer » l'export source.

## À porter aux développeurs de l'outil de saisie

Par gain décroissant. L'encodage de « Date action » a été signalé le 20/09/2026.

| Action à la source | Gain mesuré |
|---|---|
| Rendre « Conseiller numérique » obligatoire | supprime 40,4 % d'attributions déduites |
| Identifiant de séance d'atelier, ou champ « nombre de participants » | rend le comptage des ateliers défendable sans contourner la minimisation |
| Liste déroulante pour « Lieu / CMS » | supprime les 3,2 % de « Autre structure » et la dérive continue |
| Liste déroulante communes (référentiel INSEE) | supprime les 2 % hors référentiel |
| Thématique obligatoire | comble 22,9 % de trous |
| Contrôle de cohérence des dates à la saisie | supprime les 7,2 % d'incohérences chronologiques |
| Rendre « Urgence » fiable (consigne de saisie, ou champ retiré) | 101 urgences en 2024, 5 en 2025, 0 en 2026 : la case n'est plus cochée depuis août 2024 |

## Décisions à ne pas défaire

- **Balayage tactile (02/12/2026, demande de l'utilisateur).** Onglets du menu (sans Import, sans
  bouclage), Diapo Global et Diapo Rapport ; doigt vers la gauche = suivant. Décision pure :
  `decisionBalayage` / `voisinOnglet` (`gdin-pure.js`, testés) ; gestes ignorés sur la landing, un champ,
  un tableau, la carte ou une zone qui défile ; sur les onglets aussi sur un graphe, pas dans les
  diaporamas. **Tout `<table class="tbl">` va dans un `<div style="overflow-x:auto">`** : sans lui
  la page défilait horizontalement (jusqu'à 653 px pour 390) et le balayage était mort. Essayé
  sur téléphone par l'utilisateur le 02/12/2026 (« ça fonctionne ») ; seuils : 60 px, ratio 1,5, 900 ms.

- **Date du fichier source (01/12/2026, validée par l'utilisateur).** `importMeta.date_fichier`
  = date civile Paris de `File.lastModified` (`dateCivileParis`, `gdin-pure.js`), la plus
  récente des imports (`dateFichierRetenue`) ; valeur absente ou antérieure à 2000 = inconnue,
  la landing dit alors « Importé le » (`libelleDateFichier`), jamais « Fichier source ».
  Une base importée avant le 01/12/2026 n'a pas ce champ : réimporter l'export. « Site mis à
  jour le » = date Paris du commit déployé, injectée par `scripts/inject-version.js`
  (workflow et ZIP). Pas de contrôle AGORA, sur décision de l'utilisateur.

Une ligne par décision ; le récit et les mesures d'origine sont dans
`git log -p CHANTIERS.md` (version complète : avant le ménage du 28/10/2026).
« Testé » = un test unitaire ou e2e échoue si on la défait.

**Identité, provenance, stockage (20/10/2026, audits Codex)**

- **Identité d'une ligne** (`cleFusion`, `cleBaseAction`) : N° demande + types
  + date d'action + CMS + rang. Jamais le conseiller (déduit après fusion :
  l'ancienne clé dupliquait à chaque réimport), ni l'état, ni les dates de
  planification/réalisation (mises à jour par `fusionnerImport()`). Limites :
  date d'action corrigée à la source = nouvelle ligne ; le rang suppose le même
  ordre d'export.
- **Provenance du conseiller** : `conum_origine` = source | referent | deduit |
  inconnu ; `attribuerConum()` idempotent ; majoritaires par secteur calculés
  sur source et referent seulement ; « inconnu » compte dans la marge Fiabilité.
- **Sauvegarde** `gdin_snap_v4` dans localStorage ET IndexedDB, la révision la
  plus récente gagne ; écritures en file invalidées par `_storageEpoch` ; ne
  jamais supprimer l'ancienne copie avant le succès de la nouvelle.
- **Fichiers JSON** : import/export désactivés sur demande de l'utilisateur,
  y compris glisser-déposer et remplacement ; sérialisation interne du
  navigateur conservée. « Réinitialiser et importer » = `pendingData.reset`,
  jamais une globale. Ne pas confondre copie du fichier XLSX et base source.
- **États** : `categorieEtat()` ; « En cours » normalisé en « En attente ».
- **Réactivité par demande** (`deriverActions`, `delaisParDemande`, seuil 20
  demandes, AG-004, 22/10/2026) ; sans contact valide = « sans contact ».
  « 48 h » = 2 jours ouvrés, fériés non retirés : jamais « délai
  réglementaire ». Filtrer sur `jour`, jamais sur des mois.
- **Taux de réalisation** = lignes « Réalisée » / lignes, jamais
  `date_action` (renseignée à 100 %). **N/N−1** à même date, avec le type du
  filtre (`evolutionAnnuelle`).
- **Diapositives du Rapport** : un seul aiguillage `drRenderSlide()` (navigation
  et PDF) ; `#diapo-overlay` doit exister ; jamais
  `options.animation = options.animation || {}` (proxy Chart.js).
- **Tout texte importé passe par `esc()`**, y compris dans les textes d'aide
  « ? » (`setInsightQ`, écrits en HTML au clic). L'e2e d'injection doit passer
  par un **vrai import XLSX**, contenir des ateliers, et un CMS que le parseur
  reconnaît : avec un CMS hostile le sélecteur reste vide et `renderCms()` sort
  tôt (failles `lieu_raw` `949d2dd`, Par CMS et aides le 29/10/2026).
- **Un canvas Chart.js ne lit pas `var(--text)`** : couleur d'axe par
  `legendColor()`. **Une tuile à valeur texte** (`.kpi-texte`) prend la taille des
  chiffres voisins et ne rétrécit que si le libellé déborde.
- **CSP** (`b9d1fbd`, AG-005) : `img-src`/`connect-src` énumérés, jamais `*` ni
  `https:` (testé) ; `'unsafe-inline'` reste (2 `<script>`, 83 `onclick=`).
  Démo DSI : F12 → Console → `allow pasting` →
  `new Image().src='https://exemple.com/x.png'`.
- **Thématiques** (AG-004) : une fois par ligne, % de **toutes** les lignes ;
  un Top 3 se compte en union (`lignesAvecThemas`), jamais en additionnant ;
  jamais « demandes ».
- **Animations** (validées à l'œil sur téléphone le 28/10/2026 ; limite acceptée :
  une capture pendant le comptage peut montrer un chiffre intermédiaire). Un graphe
  rejoue **toujours** à son arrivée à l'écran ; la fermeture de l'écran d'accueil
  rejoue la Vue globale ; une barre de liste se vide **sans transition** avant de
  pousser ; tuiles en cascade (80 ms) (`NombreAnime`, `quandVisible`) ; jamais
  pendant l'export PDF ni l'impression (`ANIM.suspendu`, contre-preuve e2e) ; e2e
  en mouvement réduit via `contextOptions`. Un KPI ne glisse que depuis **le même
  indicateur** (emplacement + libellé + unité : 1125 % sinon) ; tout chiffre de
  18 px et plus est animé (test de balayage).
- **Fiabilité** : la marge d'un indicateur porte sur sa propre population ;
  « Solide » = moins de 1 % de défauts *détectés*, jamais « chiffres exacts ».
  La synthèse nomme l'indicateur le plus sensible, ne résume pas au pire.
  `defautsSaisie()` garde deux dénominateurs (sinon 104,9 %). Aucune marge
  estimée : toutes viennent d'`indicateursFiabilite()`. Onglet validé en l'état
  le 20/09/2026 ; « Ateliers » sans marge, voulu.
- **Les deux appels externes restent** (tuiles OSM France, `geo.api.gouv.fr`,
  AG-005, 27/10/2026) : URL littérales, aucune interpolation. Rouvrir seulement
  sur fait nouveau. **Si une carte locale revient** : le référentiel complète
  `COMMUNE_COORDS` sans l'écraser, `.js` par `<script src>` (pas `fetch`, refusé
  en `file://`), pas de simplification des tracés (fentes blanches) — code
  retiré : `82a9396`, `664e275`, `fe82b95`.

**Noms d'agents**

- **Aucun nom d'agent dans le source**, ni exclusion par nom (dépôt public) :
  tout se dérive des données. **Attribution par année**, jamais globale.

**Import et fusion**

- **Un seul parseur** `parseRows()` (il y en a eu deux, 26 % d'écart).
- **Ateliers** : clé `atl:<N° demande>|<date action>|p:<rang>` (sans le rang,
  78 % des participations supprimées).
- **`demojibakeUtf16()`** : ne pas l'assouplir ; la retirer quand un export
  complet n'affiche plus aucune cellule réparée.
- **Cycle Pass écarté par type d'action**, jamais par structure (UNA 47 a aussi
  de l'activité réelle).
- **Communes : référentiel officiel**, jamais de ressemblance (Donzac → Dondas).
- **`normCms()`** : mapping explicite d'abord (testé) ; `Villeneuve sur Lot`
  saisi comme lieu reste « Autre structure » (testé).

**Comptages et affichage**

- **Une ligne d'atelier = une participation** : afficher séances et
  participations. Les participants d'une séance ne sont pas des doublons.
- **Filtre par défaut « Accompagnement »** : les graphes de types d'action
  lisent `getFilteredSansType()` (audit des 36 autres graphes le 21/09/2026).
  États et Fiabilité ne suivent pas le filtre de type (testé). **Un seul jeu de
  filtres par écran** (testé).
- **Axe d'évolution = la période** (`moisDeLaPeriode()`), pas les données.
- **`countEntries()`** pour tout classement, jamais `count()` ; pas
  d'`indexOf()` pour les doublons (1 547 ms contre 3 ms).
- **Courbes jamais empilées, titres jamais figés sur un type**
  (`libelleLignes()`) : `revue-sens.test.js`.
- **`ACTIONS_DATA` dérivé de `DATA`** : alimente Vue globale, Rapport, Bilan et
  les deux diaporamas — ne pas le supprimer en « nettoyant » l'Import.
- **Visibilité réelle du panneau États** : test « le panneau devient réellement
  visible », à garder.

**Divers**

- **Contrôle guidé (AG-010)** : périmètre et unité explicites, composantes des
  taux comparées avant leur pourcentage ; vide distinct de zéro ; saisies non
  persistées et effacées à changement de base ou de filtres. Délai ouvré uniquement,
  sans recopier le repli calendaire du CR. Une différence nulle ne valide rien.
- **Version du paquet** : source unique `distribution/VERSION.txt`, version et
  code injectés au ZIP et à Pages ; source brute « Source non empaquetée ».
  **Thématiques du Territoire** : barres conservant les valeurs et le dénominateur.
- **AGORA** : ne pas réduire `AGORA.md` au gabarit (auto-suffisance éprouvée,
  AG-001).
- **Fond de carte** : `TUILES_URL` et `TUILES_ATTRIB` partagés par les deux
  cartes. **Options des `<select>`** : fond opaque écrit en dur (contraste
  testé dans les deux thèmes).
- **Ne pas retirer les contre-preuves** e2e (`Garde-fous IndexedDB`,
  `Classement des communes`).
- **Harnais** : générateur mulberry32 (pas un LCG en `seed % n`), combinaison
  du Rapport la plus fournie, *landing* fermé par `.lo-btn`, un seul
  `.panel.active` avant toute capture. Le proxy de développement filtre cdnjs,
  `geo.api.gouv.fr` et les tuiles : la carte se vérifie sur le site. Si le Chromium annoncé
  par `playwright.config.js` est absent, lancer avec une config temporaire hors dépôt
  (`executablePath` du navigateur présent), sans modifier la config (01/12/2026).
  Le navigateur local peut refuser `file://` ; `GDIN_TEST_URL` sert les mêmes fichiers.

**Limites connues, à assumer**

- **Pas de KPI « Urgences »** (saisie effondrée depuis août 2024) : le remettre
  seulement si un export montre une saisie régulière.
- **Rupture d'historique au 20/09/2026** : 2 853 lignes réattribuées ; un bilan
  individuel antérieur ne se compare pas à un postérieur.
- **Attribution déduite à 40,4 %** (`comblerConum()`, `applyConumAttrib()`) :
  jamais présentée comme une mesure individuelle (bandeau Fiabilité).
- **Saisie en texte libre** : les rattrapages sont des filets ; 39 lignes à
  préfixe de service (`CIP - CMS …`) et `CMS Marmande` nu restent en « Autre
  structure », non corrigé.

## Pistes d'amélioration

Pied de la première diapo et CR (« données importées le … ») alignés sur la date du fichier : proposée
le 02/12/2026, **non retenue** (l'utilisateur juge l'affichage bon, export et import le même jour) ; à
reproposer si un fichier plus ancien est importé plus tard. Pistes du 22/11/2026 réalisées ; réserves
des AG-004/008/009 : « À faire » 4.

**Contacts sans suite** (prises de contact sans accompagnement du même n° de demande), indicateur par
conseiller : proposée le 09/12/2026, **en attente** (gardée en piste par l'utilisateur). Hors app, 2026 :
347 demandes sur 1548 (22,4 %), macros `ContactsSansSuite` et `ContactsAttribues` (`GDINV2-BACKUP/releves/`).
Taux par conseiller dépendants de la déduction CMS (34 % déduits). À faire avant de coder : bloc AGORA
(critère 7), définition à trancher (sans n° de demande = non rattachable ; contact récent sans suite possible).

## Retests de Codex du 02/12/2026 (données fictives) — verdict partiel

`f8e9e20` : chiffres attendus en Vue globale, Rapport et diapo avant et après rechargement, second profil
vierge, date source et « Importé le » conformes, imports XLS tabulé et HTML à dates typées OK ; un XLS
HTML à dates non typées est refusé (déjà sur `1993a12`). `9f0e1ce` : `npm test` 375/375, aucun écart de
calcul au diff ; Chromium bloqué dans son environnement, donc parcours imports, landing, tuile Par CMS,
lisibilité sombre et PDF non vérifiés par lui (vérifiés depuis, sur poste, voir ci-dessus). **Reste à
vérifier sur un poste habilité** : le ZIP du dossier partagé, les chiffres réels, les réserves de l'audit
XSS (origine Pages partagée). Détail des preuves : `git log -p CHANTIERS.md`.

## Retest du 09/12/2026 — export CSV
Version testée : 85651f474114c2d99aa6f9afdd32f9daf9bbbb93
Données : fictives
Verdict : partiel
Testeur : Codex Cloud, session du 09/12/2026, 07 h 37 (Paris)
Preuves : `git fetch`, `git merge --ff-only` et injection de V1.12 depuis `distribution/VERSION.txt` (0). Parcours unique sous Chromium 156 vierge en HTTP local (0), avec import par l’interface de `fictif-recent.xlsx` puis `fictif-ancien.xlsx`, générés par le harnais du dépôt (3 puis 4 lignes en base). Relecture CSV en Python (0), ouverture dans LibreOffice Calc avec séparateur point-virgule et UTF-8 (0), relecture du résultat Calc (0). [CI nº 248 du SHA testé, jobs `test`, `e2e` et `deploy` réussis](https://github.com/maswaddpt47-cmyk/GDINV2/actions/runs/48133640727).
Limites : ouverture directe dans Microsoft Excel non vérifiée (Excel indisponible). Le CSV ne contient pas les identifiants nécessaires pour recompter les demandes distinctes.

- Avec filtre, `GDIN_export_Accompagnement_toutes-annees_du-05-04-2025_au-20-05-2025.csv` indique Accompagnement, toutes les années et structures, du 05/04 au 20/05/2025, et 1 ligne sur 4. Le texte exact contient « 1 lignes exportées ».
- Sans filtre, `GDIN_export_tous-types_toutes-annees_du-10-03-2025_au-20-05-2025.csv` indique tous les types, années et structures, du 10/03 au 20/05/2025, et 4 lignes sur 4 (toute la base).
- Les trois lignes donnent le filtre et la date d’export, la part de la base, puis « Fichier source du 27/11/2026 » dans les deux cas. Les huit colonnes en français et les accents sont intacts. Les deux fichiers sont encodés en UTF-8 avec BOM (`EF BB BF`).
- Depuis `992f832`, aucun chiffre existant du tableau de bord n’a changé dans le diff. Le CSV ajoute les compteurs d’export. Aucun bloc AGORA pour ce delta.

| Vue globale, données fictives | Affiché | Recompté CSV | Écart |
| --- | ---: | ---: | ---: |
| Avec filtre — lignes d’action | 1 | 1 | 0 |
| Avec filtre — conseillers actifs | 1 | 1 | 0 |
| Avec filtre — structures couvertes | 1 | 1 | 0 |
| Sans filtre — lignes d’action | 4 | 4 | 0 |
| Sans filtre — conseillers actifs | 2 | 2 | 0 |
| Sans filtre — structures couvertes | 1 | 1 | 0 |
