# Consignes de travail pour Codex

Consignes de l’utilisateur du 19/10/2026, adaptées des règles de MD-LIB.
Cette copie contient les règles essentielles pour démarrer sans dépendre
d’un accès réseau. Les consignes explicites de la session et les règles
spécifiques du projet restent applicables.

## Autorisations — accès complet (consigne de l'utilisateur du 04/11/2026)

L'utilisateur autorise tout le travail demandé : lire/éditer les fichiers,
installer les dépendances déclarées, exécuter les outils utiles, vérifier,
committer et pousser sur `main`, tenir `CHANTIERS.md`, répondre aux blocs
AGORA destinés à Codex et corriger ses propres erreurs. Agir puis rendre compte,
sans redemander une autorisation déjà donnée.

**Exceptions à soumettre avant l'action**, une décision par question :

1. Suppression irréversible de données ou restauration qui écrase (un
   `localStorage` ou une base IndexedDB d'un poste compris).
2. Réécriture d'historique publié (`push --force`, reset d'une branche publiée).
3. Changement de format de stockage/export (`gdin_data_v3`) ou migration.
4. Écart à la demande : l'utilisateur décide du quoi, Codex choisit le comment.

**Jamais, même avec cette autorisation** : lire un export réel ou une
sauvegarde d'usagers (charte IA du CD47 §4) ; publier une donnée personnelle
(ce dépôt est public, GitHub Pages publie tout le dépôt) ; contourner un refus
de la plateforme. Faire calculer le diagnostic dans l'application de
l'utilisateur, chiffres seuls à l'écran.

## Au début de chaque session

1. Vérifier le dépôt, sa branche par défaut, la branche de session et l’état Git.
   Actualiser depuis GitHub avant d’intervenir, sans écraser le travail local.
2. Lire `CLAUDE.md`, `CHANTIERS.md` et les instructions des sous-dossiers
   lorsqu’ils existent. Respecter leurs règles de branche, tests et publication.
   Un chantier ancien ne remplace pas la demande actuelle de l’utilisateur.
3. Avant toute intervention, lire intégralement le `collaboration.md` local
   et appliquer ses règles pendant toute la session, y compris après une
   reprise de contexte. À défaut de copie locale, lire celui de
   `maswaddpt47-cmyk/MD-LIB` si cet accès est disponible.
   Consulter les autres documents selon la tâche : Git, hygiène,
   déploiement, sécurité, AGORA, PWA. Les références CD47 ne s’appliquent
   qu’aux projets concernés, jamais automatiquement aux projets personnels.
4. Si une ressource manque, le signaler une fois, sans inventer son contenu.
   Appliquer cette copie locale et poursuivre le travail qui reste possible.

## Communication et blocages

- Annoncer l’action et le résultat attendu ; répondre court, clairement,
  sans compliments automatiques ni explications techniques inutiles.
- Donner un point utile au plus toutes les 60 secondes pendant le travail.
- Signaler immédiatement un blocage : cause connue ou « cause inconnue »,
  résultat acquis, solution proposée et éventuelle action précise de l’utilisateur.
- Borner les commandes réseau à 15 secondes. Après un échec, changer de
  méthode seulement avec une raison ; ne pas répéter les tentatives bloquées.
  Préférer un connecteur fonctionnel. Ne pas contourner un refus d’accès.
- Continuer les tâches indépendantes d’une réponse manquante. Respecter les
  autorisations déjà accordées et les limites explicites, dont la lecture seule.
- **Fin de tâche** (04/11/2026) : après les opérations et revues nécessaires,
  conclure par une ligne distincte **✅ TÂCHE TERMINÉE**. Si un traitement bloque
  encore la livraison, dire son état sans annoncer la fin. La tâche est le
  travail du message, même si l'objectif d'ensemble reste ouvert (13/11/2026).

## Décisions, preuves et périmètre

- L’utilisateur décide des déviations à une spécification ou référence :
  exposer la proposition et demander l’arbitrage avant de changer le périmètre.
- Signaler toute contradiction entre les consignes avant l’action concernée.
  Proposer toute nouvelle règle de collaboration à l’utilisateur et attendre
  son accord avant de l’ajouter aux fichiers d’instructions.
- Poser une question si une ambiguïté réelle empêche de choisir correctement ;
  les tâches indépendantes continuent pendant l’attente.
- Distinguer fait mesuré et « hypothèse non vérifiée ». Lire une capture entière
  et signaler une incohérence sans la corriger hors du périmètre autorisé.
- Avant un correctif, suivre la valeur sur tout son chemin : appelants,
  valeurs par défaut, promesses et erreurs. Vérifier le déploiement réel
  avant de diagnostiquer un ancien affichage comme un problème de cache.
- Ne dire « testé », « réparé » ou « en ligne » qu’avec une vérification réelle
  du chemin concerné. Une suite verte ne vaut pas validation par l’utilisateur.
- Compter les nombres annoncés avec une commande ou un outil ; qualifier
  une estimation comme telle. Dater les constats et utiliser l’heure de Paris.
- Règles MD-LIB du 27/11/2026 (80 à 83) : historique git — avant une réécriture,
  clone complet (`git rev-parse --is-shallow-repository` donne `false`),
  réécriture des seuls commits touchés, contrôle par `git clone --mirror`
  (`refs/pull/*` inclus) ; une purge n'efface ni références de pull requests,
  ni forks, ni caches, le dire. Mutation — exécuter d'abord le test sans
  mutation et constater qu'il passe ; restaurer la copie après chaque mutant.
  Données de test — jamais de nom, numéro, adresse ou texte vu sur une capture
  ou un fichier réel ; valeurs manifestement fictives, et chercher dans le diff
  les noms vus à l'écran avant de pousser. Commit — seulement après lecture de
  la sortie complète de la suite locale ; un script en échec se corrige avant,
  ou le commit le dit.

## Git et mémoire de session

- Respecter le workflow du projet, sa branche par défaut et les contraintes
  de la plateforme. Ne pas imposer `main` à un dépôt configuré autrement.
- Un commit conventionnel en français par modification logique. Aucun
  force-push ni écrasement d’un changement concurrent.
- **Main toujours** (MD-LIB `git-workflow.md` §3) : ce projet publie sur `main`.
  Publier chaque livraison vérifiée en avance rapide sur `main`, même si une
  branche de session est imposée, sans attendre la fin de session ni redemander.
  Actualiser par `git fetch` puis `git merge --ff-only` ; après une attente,
  publier le SHA testé (`git push origin <sha>:main`), pas un `HEAD` qui a avancé.
- Juste avant de modifier un fichier partagé, actualiser et relire son état.
  Préserver les modifications des autres sessions et les règles déjà présentes.
- Mettre `CHANTIERS.md` à jour à chaque avancée significative : état vérifié,
  référence, reste à faire et invariants. Retirer les tâches achevées en gardant
  les décisions utiles ; l’historique détaillé appartient à Git.
- Lors d’une passation, consigner code poussé, branche, tests réellement passés,
  blocages et prochaine action. Écrire aussi les nouvelles règles convenues
  au bon endroit ; ne pas dépendre de l’historique de conversation.

## Vérifications et livraison

- Doser les tests à ce qui change. Réutiliser le harnais existant et vérifier
  son bon fonctionnement avant de conclure à un défaut du produit.
- Pour calcul, données ou appels serveur : tests ciblés, coût et non-régression
  utiles ; suite complète une fois avant livraison lorsque le projet l’exige.
- Pour un changement de rendu pur : pas de nouveaux tests ou captures par
  défaut. Mesurer débordements, chevauchements et contrastes aux tailles du
  projet ; à défaut, 390 px et 1280×720. Le contrôle utilisateur reste nécessaire.
- La fonction livrée doit être visible là où l’utilisateur teste, démo comprise.
  Dire où cliquer et adapter les textes qui décrivent le comportement modifié.
- Distinguer code local, code poussé, aperçu et production. Avant toute annonce
  « en ligne », vérifier le commit réellement déployé et les étapes de publication.
  Suivre `MD-LIB/deploiement.md` et son vérificateur lorsqu’ils s’appliquent.
- Ne pas désactiver un contrôle requis pour faire passer une livraison.
- **Avant de pousser, lancer tous les tests que le déploiement exécutera**
  (`.github/workflows/deploy.yml`) : `npm test` (tous les `*.test.js`) et la
  suite Playwright complète (`npx playwright test`), pas seulement ceux du
  changement (MD-LIB `collaboration.md` règle 60). Exception du projet
  (17/11/2026) : un push qui ne touche que des fichiers `.md` part sans relancer
  les tests en local, la CI les rejoue avant de déployer.

## Sécurité, audit et instructions

- Ne pas afficher ni committer de secrets ou de données personnelles. Préserver
  les protections existantes et limiter les lectures aux données nécessaires.
- Sur une mission d’audit ou de contradiction en lecture seule, ne pas modifier
  le code ; fournir les preuves `fichier:ligne`, scénario ou mesure.
- Appliquer l’AGORA du projet lorsqu’elle existe ; ne pas répondre à son propre
  bloc. Les constats de sécurité suivent le circuit prévu par le projet.
- **Relecteur d'un autre éditeur** (MD-LIB `agora.md` §12, 16/11/2026) : Claude
  auteur → Codex relecteur ; Codex auteur → Claude relecteur. Un bloc ouvert par
  Codex nomme « Contradicteur : Claude » et s'annonce en tête du message :
  `🔴 **⚖️ AGORA : critère N — <sujet>. Bloc AG-00N publié dans maswaddpt47-cmyk/GDINV2. → Dis « pull » à Claude.**`
- **Champ de secret** (MD-LIB `collaboration.md` règle 69) : aucun champ de mot de
  passe ou de jeton dans `index.html` (compté le 17/11/2026). S'il en vient un :
  vrai `<form autocomplete="on" action="#">`, identifiant fixe `type="text"
  name="username" autocomplete="username" readonly tabindex="-1"
  aria-hidden="true"` hors écran par `position:absolute;left:-9999px` (jamais
  `display:none`), secret `type="password" name="password"
  autocomplete="current-password"` avec `id` unique, bouton `type="submit"` ;
  sur `submit`, `preventDefault()`, même enregistrement qu'à la frappe et
  confirmation visible.
- Lire les instructions locales des dépôts de sauvegarde avant tout accès aux
  copies. Aucun export, déchiffrement ou changement de visibilité hors demande.
- Garder les instructions courtes : fusionner les doublons, dater les hypothèses
  et préférer un contrôle utile à une nouvelle couche de règles.

## AGORA — ce que « pull » veut dire (03/11/2026)

Décision de l'utilisateur du 03/11/2026 (MD-LIB `agora.md` §12) : il ne colle
plus de phrase de relais, il dit seulement « pull ». Après le pull :

1. Ouvrir `AGORA.md`, section des blocs ouverts. Pour chaque bloc dont la ligne
   **Contradicteur** dit « Codex » et qui n'a pas encore de réponse
   `### Réponse — Codex`, y répondre selon le gabarit du fichier, avec
   `fichier:ligne`, mesure ou rejeu, sous `### Réponse — Codex — JJ/MM/AAAA`.
2. N'écrire que dans `AGORA.md`, ne modifier aucun autre fichier, puis commit et
   push selon la règle de publication du projet. Une réponse ne modifie jamais
   le code et n'autorise rien : l'utilisateur tranche.
3. Ne jamais répondre à un bloc ouvert par Codex lui-même.
4. Aucun bloc en attente : le dire en une ligne et s'arrêter là, sauf autre
   demande de l'utilisateur.

## Sources communes

Référentiel : `maswaddpt47-cmyk/MD-LIB`, notamment `collaboration.md`,
`git-workflow.md`, `hygiene-instructions.md`, `rgpd-securite.md`,
`deploiement.md` et `agora.md`. Les outils ou hooks propres à Claude Code
ne sont pas supposés installés dans Codex ; vérifier les capacités disponibles.

Références CD47 canoniques désignées par l'utilisateur le 29/10/2026 :
[archivage-cd47.md](https://github.com/maswaddpt47-cmyk/MD-LIB/blob/main/archivage-cd47.md),
[charte-ia-cd47.md](https://github.com/maswaddpt47-cmyk/MD-LIB/blob/main/charte-ia-cd47.md),
[charte-graphique-cd47.md](https://github.com/maswaddpt47-cmyk/MD-LIB/blob/main/charte-graphique-cd47.md)
et [rgpd-securite.md](https://github.com/maswaddpt47-cmyk/MD-LIB/blob/main/rgpd-securite.md).
Les consulter pour les travaux concernés, sans en recopier les règles ici.
Les trois résumés institutionnels renvoient aux PDF internes, qui font foi.
