# Chantiers — GDINV2

État au **24/12/2026**, application `b478e40` (dernier ZIP remis : V1.13, `188f095`) ; depuis le 09/12 : diapo évolution mensuelle années inversées, période en mm/aaaa. Dépôt de la V1.13 dans le dossier partagé non déclaré. AG-010 clos le 22/11/2026 sur décision de l'utilisateur. Landing, date du fichier, balayage : « Décisions à ne pas défaire ».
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
  - **Risque du drive** : un espace partagé diffuse ce qu'on y dépose. **Il porte l'application, jamais
    les données** (fichier source, CSV détaillé, ancien export JSON).
  - **Constaté** : `geo.api.gouv.fr` et les tuiles fonctionnent en `file://` ; la CSP est la seule protection embarquée.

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
- **Animations** (validées sur téléphone le 28/10/2026) : un graphe rejoue à son arrivée à l'écran, une barre
  de liste se vide sans transition, tuiles en cascade (`NombreAnime`, `quandVisible`) ; **jamais pendant l'export
  PDF ni l'impression** (`ANIM.suspendu`, contre-preuve e2e) ; e2e en mouvement réduit. Un KPI ne glisse que
  depuis le même indicateur (emplacement + libellé + unité : 1125 % sinon).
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
- **Harnais** : générateur mulberry32 (pas un LCG en `seed % n`), *landing* fermé par `.lo-btn`, un seul
  `.panel.active` avant toute capture. Le proxy de développement filtre cdnjs, `geo.api.gouv.fr` et les tuiles.
  Chromium absent : config temporaire hors dépôt (`executablePath`). `file://` refusé : `GDIN_TEST_URL`.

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

**Vue « CMS seulement » par URL (`?m=c47-k7q2x`, jeton peu évident, pas un contrôle d'accès ; seul l'onglet « Par CMS » reste ; copie publiée au déploiement dans le sous-dossier `w8k3p7/` ; lien par CMS `&c=mot` qui n'enregistre que ce CMS ; AG-011 clos ; 24/12/2026)** : demande de la cheffe de l'utilisateur (24/12/2026). **Codée le
24/12/2026 sur « n'attends pas, vas-y »**, selon l'amendement de Codex (AG-011, `85af963`, bloc resté ouvert : l'utilisateur
tranche avec sa cheffe). `anonymiserAgents` (`gdin-pure.js`) vide conseiller et référents-conseillers avant tout
stockage ; clés `gdin_cms_*` et IndexedDB séparées (aucun chemin ne touche la base complète) ; onglets Par conseiller,
Rapport, Fiabilité et sections nominatives masqués, diapos Rapport/Par conseiller retirées, CSV sans colonne
conseiller. Vérifié sur données fictives : totaux, orienteurs externes et tableaux identiques à la vue complète (aux colonnes
conseiller près), aucun nom nulle part, 4 mutants rejetés. **Pas de contrôle d'accès** : retirer le paramètre rend la
vue complète. Hors V1 : Rapport par CMS, compteur de « lapins », orientations « du CMS » (décisions de l'utilisateur).
Réserve de l'auteur : un CMS tenu par un seul conseiller le désigne quand même ; alternative : un PDF par CMS.

## Retests de Codex du 02/12/2026 (données fictives) — verdict partiel

`f8e9e20` et `9f0e1ce` : chiffres conformes avant/après rechargement, `npm test` 375/375, aucun écart de calcul ;
parcours navigateur non vérifiés par Codex (vérifiés depuis sur poste). **Reste à vérifier sur un poste
habilité** : ZIP du dossier partagé, chiffres réels, réserves de l'audit XSS (origine Pages partagée).

## Retest du 09/12/2026 — export CSV (verdict partiel)

Codex, `85651f4`, données fictives, CI nº 248 verte : nom de fichier, 3 lignes d'en-tête, 8 colonnes, UTF-8 BOM
conformes ; recomptage = affichage (écart 0). **Non vérifié** : ouverture dans Excel ; le CSV ne permet pas de
recompter les demandes distinctes. Détail : `git log -p CHANTIERS.md`.

## Retest du 26/12/2026 — reprise ciblée
Version testée : aff3a36d9659a4e35d434e7a00ad1d7dcecc0b15
Données : fictives
Verdict : partiel
Preuves : Codex, diff b478e406dc137c592282147f232fbc7a19bd9931..aff3a36 lu : réduction des agents et du périmètre à l'import CMS, clés localStorage et base IndexedDB distinctes, CSV CMS sans colonne conseiller, copie CMS produite par deploy.yml ; recette ZIP et format de sauvegarde du mode complet inchangés. CI du SHA exact : https://github.com/maswaddpt47-cmyk/GDINV2/actions/runs/51649751548 (#267), test, e2e et deploy réussis, aucune de ces suites relancée. Contrôle complémentaire hors dépôt sur copie isolée du SHA, Chromium 156 : 6 contrôles ciblés réussis, code retour 0, sortie entière lue ; deux vrais XLSX fictifs de 4 lignes chacun, base complète fictive de 8 lignes conservée à l'identique dans localStorage et IndexedDB ; périmètre Marmande de 6 lignes / 4 demandes, réimport des deux fichiers : 0 ajout ; affiché 6 / recompté 6 / CSV 6, écart 0, CSV à 7 colonnes sans conseiller, aucun nom des conseillers fictifs en base CMS ; reprise après fermeture complète du navigateur puis depuis IndexedDB seule, réinitialisation CMS et réimports conformes ; recette du sous-dossier w8k3p7 exécutée localement, 6 ressources HTTP 200, liens Marmande (6 lignes) et Agen Montanou (2) séparés, aucune erreur de page ou HTTP. Préparation du harnais corrigée hors dépôt (cache npm, écriture XLSX, libellé de lieu reconnu), sans changer l'application.
Limites : accès au ZIP depuis un poste de secours CD47, contenu et version du ZIP déjà remis, dépôt effectif dans le dossier partagé et chiffres réels non vérifiés ; réserves de l'audit XSS, notamment origine partagée, non levées. La copie de déploiement a été testée localement, pas le site Pages en direct. Reprise ciblée sur la vue CMS uniquement : aucune restauration générale, ni test supplémentaire de présentation, ni contrôle d'un fichier d'usager ; les chiffres réels se contrôlent dans l'application du propriétaire, chiffres seuls. Ce constat ne vaut pas décision du propriétaire sur la référence.

## Retest du 28/12/2026 — date de Paris dans le test du ZIP
Version testée : 097861f905165634945b9df6fdf27f5485898976
Données : fictives
Verdict : réussi
Preuves : Diff depuis aff3a36 limité à la passation et à version.test.js. CI https://github.com/maswaddpt47-cmyk/GDINV2/actions/runs/51977652463 réussie (test, e2e, deploy). Sous UTC, exécution isolée du lanceur et du calcul du jour du SHA sur trois commits fictifs. Le 26/12/2026 à 22 h 59 et 23 h 01 UTC donne les 26 et 27 décembre à Paris. Le 26/06/2026 à 22 h 01 UTC donne le 27 juin. Trois assertions réussies.
Limites : Verdict limité au calcul du jour du test. Recette ZIP et imports inchangés, aucune reprise rejouée. Accès de secours CD47, chiffres réels et réserves XSS non vérifiés.
