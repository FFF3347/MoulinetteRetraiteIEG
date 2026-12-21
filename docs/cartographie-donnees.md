# Cartographie des données — Moulinette retraite IEG

- **État analysé :** branche `main`, version applicative **3.5.3**
- **Commit de référence :** `f016f3b38feddc08446a8cbaf35c83b7878bfa5b`
- **Date de l'analyse :** 21 décembre 2026
- **Méthode :** inventaire direct du code `index.html`, des champs HTML, des extracteurs PDF, des fonctions de calcul, des tests, de `data/rules.json`, de `data/modele-donnees.json` et de la documentation existante.
- **Périmètre :** cartographie fonctionnelle et technique de ce que la version 3.5.3 fait réellement. Ce document ne constitue pas une validation juridique des règles de retraite.

> **Règle de lecture.** « Automatique » signifie qu'une valeur est effectivement extraite ou calculée par le code actuel. La présence d'un champ dans le modèle JSON ou dans le référentiel métier ne prouve pas qu'il est utilisé par l'application.

## 1. Architecture réelle des données

Le fonctionnement observé est le suivant :

1. L'utilisateur importe un ou plusieurs PDF.
2. Le navigateur extrait le texte avec PDF.js. Si le texte exploitable est insuffisant, Tesseract réalise un OCR après rendu des pages.
3. `typ()` identifie un type parmi C01, relevé de carrière, CRI, CET et notification MDPH.
4. `ext()` applique des expressions régulières propres au type de document et alimente un objet temporaire d'import.
5. `appl()` reporte une partie de ces valeurs dans les champs HTML, marque les champs auto-remplis et conserve des métadonnées dans `DOCS` et des séquences C01 dans `C01S`.
6. `calc()`, `sim()`, `nr()`, `chk()` et `fin()` calculent les résultats, contrôles et estimations.
7. Les résultats peuvent être imprimés ou exportés dans un dossier A4.

**Important :** le modèle `data/modele-donnees.json` décrit un modèle normalisé souhaité/indicatif. Le moteur de la V3.5.3 ne construit pas cet objet complet : il utilise principalement des variables de formulaire, `DOCS`, `C01S` et des objets locaux. Le JSON de modèle n'est pas chargé par `index.html`.

## 2. Inventaire des documents et des extractions

| Document | Détection | Données effectivement extraites | Destination / utilisation | Limites constatées |
|---|---|---|---|---|
| Fiche carrière C01 | « Fiche C01 » ou « Déroulement de carrière » | Date de naissance ; date d'entrée IEG ; code de contrat ; unité/affectation textuelle ; points NR datés ; NR de l'en-tête ; date d'édition | `nais`, `entree`, `C01S`; courbe NR et contrôles croisés | Les fonctions d'extraction ne reconstituent pas un historique exhaustif des emplois, taux de service actif, interruptions, motifs et quotités. La donnée « unité » est conservée dans la séquence mais peu exploitée. |
| Relevé de carrière tous régimes | « Relevé de carrière » | Total trimestres + jours ; trimestres par année ; bonifications services actifs CNIEG ; majorations/bonifications enfants ; périodes datées avec taux pour estimation des services actifs ; dates d'édition et début d'affiliation | `T0`, `an`, `t16/t18/t20/t21`, `bon`, `enf`, `sa`, `DOCS.rel` | Le relevé n'est pas interprété comme une carrière détaillée par nature de trimestre. Les lignes annuelles ne distinguent pas de façon fiable cotisés, assimilés et réputés cotisés. |
| Extrait GTA / CRI | « Compte rendu individuel » ou « Éléments variables de temps » | Soldes fin de mois de congés annuels, congés d'ancienneté, RTT/dû ; lignes RC détectées et sommées ; date d'édition | `CA`, `ANC`, `RTT`, `RC`, `DOCS.cri`; calcul des jours avant départ et contrôles de fraîcheur | Le CRI peut être provisoire et daté d'un mois précis. L'extracteur retient le dernier nombre d'une suite pour certains soldes. Les autres rubriques du CRI ne sont pas toutes modélisées. |
| Relevé CET | « Votre situation au » et « ÉPARGNE TEMPS » | Solde heures/jours repéré dans les séquences numériques ; horaire journalier estimé à partir du ratio heures/jours ; date de situation si format reconnu | `CET`, `hh`, `DOCS.cet`; calcul de fin de carrière | Pas de reconstitution fiable de toutes les opérations, sous-comptes, monétisable/non monétisable/abondement ni valorisation en euros, malgré leur présence dans le modèle JSON. |
| Notification MDPH | « MDPH », « CDAPH » ou « Maison Départementale » | Détection d'une attribution de RQTH ; détection d'une mention explicite de taux inférieur à 50 % | `rq`, `tx` | Ne lit pas de façon générale les dates de validité, le taux ≥50 %, les périodes successives ou les décisions détaillées. La date de reconnaissance ≥50 % reste à saisir. |

### 2.1 Détail des extractions C01

Les C01 importées sont stockées dans `C01S`, indexées par code de contrat. Les points NR sont des couples période/valeur. Les C01 sont ensuite fusionnées chronologiquement pour tracer le NR, en retenant la valeur la plus élevée si plusieurs points tombent sur la même période.

La courbe affiche une tendance globale et une tendance récente (fenêtre glissante de dix ans), projetées à 60, 62 et 64 ans. Elle exige au moins deux points datés distincts. Elle ne constitue pas une projection RH contractuelle.

### 2.2 Détail des extractions du relevé de carrière

- Le total enregistré est converti en trimestres décimaux : trimestres + jours / 90.
- Les lignes annuelles « AAAA N trim. » alimentent un dictionnaire par année.
- Les cumuls avant 16, 18, 20 et 21 ans sont calculés à partir de ces seules lignes annuelles et de la date de naissance.
- Les bonifications services actifs sont isolées dans `bon`.
- Les lignes de majoration/bonification enfants sont additionnées puis plafonnées à deux trimestres pour le champ carrière longue.
- Les périodes datées contenant des taux sont exploitées pour estimer les années de services actifs pondérées.

**Point critique :** le nombre annuel de trimestres ne donne pas, à lui seul, la nature juridique de chaque trimestre. Il ne permet donc pas de déduire les trimestres cotisés pendant une période de handicap reconnue.

### 2.3 Détail des extractions GTA / CET

Les soldes GTA sont des heures. La conversion en jours utilise un horaire journalier saisi (par défaut 7 h pour les congés, 7 h pour le CET). Les RC sont sommés sur les lignes reconnues par le motif d'extraction. Le CET est converti en jours avec l'horaire CET.

Le code calcule ensuite les congés générés pendant la prise du CET selon une hypothèse e-VD, ainsi que le bonus pré-retraite. Ces résultats sont des estimations dépendantes des paramètres et hypothèses, pas des soldes directement extraits.

## 3. Dictionnaire des champs de saisie

### 3.1 Profil et durée d'assurance

| ID technique | Libellé / sens | Origine actuelle | Rôle |
|---|---|---|---|
| `nais` | Date de naissance | C01 ou saisie | Génération, âges et barèmes |
| `entree` | Date d'entrée dans les IEG | C01 ou saisie | Ancienneté IEG, contrôles et services actifs |
| `T0` | Trimestres enregistrés tous régimes | Relevé ou saisie | Base de durée d'assurance |
| `an` | Dernière année complète du relevé | Relevé ou saisie | Date d'arrêt des données et projection |
| `dar` | Durée d'assurance requise | Valeur issue du barème générationnel, modifiable | Taux plein / durée requise |
| `bon` | Bonifications services actifs | Relevé ou saisie | Variante avec/sans bonifications |
| `bonOK` | Inclure les bonifications dans la variante | Case cochée par défaut | Modifie la durée utilisée dans les scénarios |
| `t16`, `t18`, `t20`, `t21` | Trimestres acquis avant les âges repères | Cumul automatique des lignes annuelles, sinon saisie | Condition de début précoce carrière longue |
| `enf` | Trimestres enfants réputés cotisés (0 à 2) | Extraction du relevé ou saisie | Ajout à la durée carrière longue |

### 3.2 Services actifs et scénarios

| ID technique | Libellé / sens | Origine actuelle | Rôle |
|---|---|---|---|
| `sa` | Années de services actifs | Estimation des périodes du relevé ou saisie | Détermination prudente de la voie services actifs |
| `sst` | Date de début du poste testé | Saisie scénario | Projection d'une période future |
| `stx` | Taux de service actif du poste testé | Saisie scénario | Pondération de la période future |
| `senf` | Trimestres enfants supplémentaires du scénario | Saisie scénario | Test d'une hypothèse alternative |
| `dosH` | Option de dossier/export lié au handicap | Saisie UI | Paramètre d'affichage/export ; ne remplace pas les justificatifs |

### 3.3 Handicap

| ID technique | Libellé / sens | Origine actuelle | Rôle |
|---|---|---|---|
| `rq` | RQTH présente | Détection MDPH ou saisie | Contrôle d'information |
| `tx` | Taux d'incapacité connu (<50 %, ≥50 %, inconnu) | Détection partielle MDPH ou saisie | Qualification de la voie handicap |
| `shd` | Date de reconnaissance ≥50 % | Saisie | Date de reconnaissance retenue dans le scénario |
| `hstart` | Début connu des difficultés de santé | Saisie | Alerte sur une éventuelle étude rétroactive |
| `hrqth` | Début de RQTH | Saisie | Analyse informative, notamment RQTH seule après 2016 |
| `hevidence` | Disponibilité des justificatifs médicaux anciens | Saisie | Qualifie les conseils de démarche |
| `shq` | Trimestres cotisés pendant les périodes de handicap reconnues | Saisie manuelle | Condition indispensable au calcul handicap |
| `hage` | Âge minimal testé (55 à 64 ans selon options) | Saisie / valeur par défaut | Âge d'ouverture testé |
| `srq` | Trimestres cotisés requis selon barème CNIEG | Pré-rempli selon âge et génération, modifiable | Seuil de durée cotisée handicap |

**Non-automatisation volontaire :** `shq` n'est pas déduit du total `T0`, des trimestres annuels ou des trimestres avant 16–21 ans. Il faut rapprocher les périodes administrativement reconnues et les périodes réellement cotisées. La date de début des difficultés médicales ne vaut pas reconnaissance administrative rétroactive. La V3.5.3 propose de solliciter une étude CNIEG mais n'ajoute aucun trimestre ancien automatiquement.

### 3.4 Fin de carrière et temps

| ID technique | Libellé / sens | Origine actuelle | Rôle |
|---|---|---|---|
| `hc` | Heures par jour pour congés | Valeur par défaut / saisie | Conversion heures en jours |
| `hh` | Heures par jour pour CET | Estimation du relevé CET ou saisie | Conversion CET en jours |
| `dsol` | Date des soldes GTA | Saisie | Référence des soldes |
| `CA` | Congés annuels (heures) | CRI ou saisie | Jours à poser |
| `ANC` | Congés d'ancienneté (heures) | CRI ou saisie | Jours à poser |
| `RTT` | Réduction horaire due (heures) | CRI ou saisie | Jours à poser |
| `RC` | Repos compensateurs (heures) | CRI ou saisie | Jours à poser |
| `CET` | CET total à poser (heures) | CET ou saisie | Jours à poser |
| `alsace` | Option jours fériés Alsace-Moselle | Case | Calendrier de jours ouvrés |
| `cag` | Estimer les congés générés pendant le CET | Case cochée par défaut | Estimation complémentaire |
| `voie` | Voie de départ sélectionnée | Résultat calculé / choix | Alimente la date envisagée |
| `dep` | Date de départ en inactivité envisagée | Sélection ou saisie | Calcul fin de carrière |
| `dem` | Date d'envoi de la demande | Saisie ou date recommandée | Calcul du bonus pré-retraite |
| `ov_*` | Jours retenus par source | Saisie dynamique | Permet de corriger les jours calculés |

## 4. Données calculées et flux de dépendances

| Résultat / donnée calculée | Dépendances principales | Fonction / traitement | Niveau d'automatisation |
|---|---|---|---|
| Âge légal et date d'ouverture | `nais`, `T0`, `dar`, `an` | Barème générationnel et projection à 4 trimestres/an | Automatique, sous hypothèse |
| Début précoce carrière longue | `nais`, `t16/t18/t20/t21` | Seuil de 5 trimestres (4 pour naissance oct.–déc.) avant fin de l'année repère | Automatique si historique annuel suffisamment renseigné |
| Durée carrière longue | `T0`, `bon`, `bonOK`, `enf`, `dar`, `an` | Deux variantes avec/sans bonifications, ajout des trimestres enfants ; projection | Partiel : `T0` est un proxy, pas une ventilation exhaustive des périodes cotisées |
| Services actifs | `sa`, `entree`, génération ; scénario `sst/stx` | Barèmes, ancienneté IEG minimale, projection conditionnelle | Partiel : chronologie des paliers, interruptions et taux historiques incomplets |
| Handicap | `shd`, `hage`, `srq`, `shq` | Date la plus tardive entre âge minimal, durée cotisée projetée et reconnaissance | Partiel : `shq` et reconnaissance sont manuels ; projection future à 4 trimestres/an |
| Analyse rétroactivité handicap | `hstart`, `hrqth`, `shd`, `hevidence` | Messages d'information et recommandation de demande d'étude CNIEG | Automatique à partir des dates déclarées, sans décision ni validation de périodes |
| Courbe NR | Points NR C01, dates, âge | Fusion des contrats, régression globale et fenêtre récente de dix ans | Automatique sur les points extraits |
| Contrôles de cohérence | `DOCS`, `C01S`, dates, totaux | Contrôles de fraîcheur, continuité et concordance inter-documents | Automatique, règles heuristiques |
| Jours à poser | `CA/ANC/RTT/RC/CET`, `hc/hh`, `dep/dem`, options | Conversion heures/jours, congés générés CET, bonus, jours ouvrés/fériés | Automatique sous hypothèses et corrections manuelles |
| Dossier A4 / valeurs e-VD | Résultats, soldes et paramètres | Génération HTML imprimable/anonymisée | Automatique, sous réserve de vérification des valeurs |

## 5. Référentiel métier : couverture et statut

Le fichier `data/rules.json` contient les familles suivantes :

| Famille | Contenu | Statut observé dans le référentiel |
|---|---|---|
| Périmètre IEG | Date de fermeture du régime spécial, affiliation minimale, suspension LFSS 2026 | Vérifié |
| Âge légal | Barème par génération | Vérifié |
| Mise en inactivité employeur | Âge de mise en inactivité | Vérifié |
| Durée d'assurance requise | Trimestres requis selon génération | Vérifié |
| Carrière longue | Paliers d'âge, début précoce, trimestres enfants, bonifications | Règle principale marquée vérifiée ; limites de durée cotisée documentées |
| Services actifs | Ancienneté IEG, paliers 3/6/9/12/15 ans, générations 1975+, bonifications | Règle générale marquée vérifiée ; calcul de plusieurs chronologies non automatisé |
| Handicap | Seuil, âge, durée cotisée, majoration et justificatifs | Vérifié dans le référentiel ; reconstitution individuelle non automatisée |
| Situation familiale / parent | Un, deux, trois enfants et extinction des dispositifs | Non vérifié dans le référentiel |
| Autres cas d'ouverture | Invalidité, longue maladie, parent d'enfant handicapé, etc. | Informative, sans calcul automatique |
| Conventions de calcul | 90 jours/trimestre, plafond annuel, projection | Vérifié |
| Décote / surcote | Références | À compléter / non vérifié |
| CET et congés | Règles d'entreprise, conversion et documentation | Premier jet / à documenter |
| Mise en inactivité et congés e-VD | Demande, bonus, calendrier et hypothèses | Non vérifié officiellement |
| Dispositif le plus favorable | Application de la date la plus favorable | Vérifié selon courrier CNIEG cité |
| Études préalables CNIEG | Conditions d'âge d'étude | Vérifié selon courrier CNIEG cité |

Le référentiel `rules.json` est documentaire : **le moteur ne le charge pas dynamiquement**. Les règles effectivement exécutées sont codées dans `index.html`. Il faut donc maintenir la cohérence entre le code et le référentiel lors de chaque évolution.

## 6. Modèle de données JSON : écart avec l'application réelle

`data/modele-donnees.json` présente un schéma conceptuel comprenant notamment :

- personne : naissance, enfants, RQTH, périodes ;
- IEG : entreprise, statut, emploi, périodes CNIEG, événements de carrière ;
- relevé retraite : total, ventilation annuelle/par régime, bonifications, périodes hors IEG ;
- temps : CRI, CET détaillé, opérations et soldes par compartiment ;
- hypothèses de projection ;
- contrôle et confidentialité.

À la date de l'analyse, ce schéma **n'est pas le stockage interne réellement utilisé** et plusieurs champs sont plus riches que les extractions présentes. Il ne faut pas s'en servir comme preuve qu'une information est actuellement lue ou calculée.

## 7. Lacunes et priorités de fiabilisation

### Priorité 1 — données déterminantes pour les droits

1. **Handicap — trimestres cotisés pendant les périodes reconnues (`shq`).** Construire une aide à la reconstitution à partir de périodes datées, taux reconnu, nature de la preuve et carrière annuelle détaillée. Ne jamais substituer le total tous régimes. Toute valeur calculée doit rester provisoire et validée par l'utilisateur.
2. **Carrière longue — durée cotisée.** Distinguer durée d'assurance, trimestres cotisés et périodes réputées cotisées, avec plafonds par catégorie. Le total `T0` n'est pas une ventilation suffisante.
3. **Services actifs — chronologie réelle.** Extraire les périodes successives, taux, interruptions, catégories et dates d'acquisition des paliers. Le seul total d'années `sa` ne suffit pas pour les générations où la date de totalisation détermine le droit.
4. **C01 — historique professionnel structuré.** Extraire chaque ligne de déroulement de carrière avec dates début/fin, emploi, catégorie, taux et NR, et non uniquement les points NR.

### Priorité 2 — robustesse des imports

5. **Relevé retraite — parser structuré.** Gérer explicitement les tableaux, les régimes multiples, les années, les périodes et les libellés de nature de trimestre ; éviter de se fier à une expression régulière globale après aplatissement des espaces.
6. **MDPH — périodes et décisions.** Identifier les dates de début/fin et les taux exacts, en conservant la référence de la décision. Les périodes reconnues doivent pouvoir se chevaucher avec les périodes cotisées.
7. **CET — soldes par compartiment.** Distinguer monétisable, non monétisable, abondement, heures, jours et euros ; détecter la date de situation sans inférence fragile.
8. **CRI — soldes et dates.** Conserver les lignes extraites avec leur libellé et leur valeur source, au lieu de ne garder que des totaux. Identifier explicitement le caractère provisoire et le mois concerné.

### Priorité 3 — gouvernance des données

9. Introduire un objet de données runtime unique, versionné, avec valeur, unité, source documentaire, page/zone, date du document, méthode d'extraction, confiance, statut de validation utilisateur et éventuelles corrections manuelles.
10. Séparer clairement **valeur source**, **valeur normalisée**, **valeur calculée** et **hypothèse**.
11. Faire produire automatiquement un inventaire des champs HTML, des extracteurs, des variables lues par les calculs et des règles référencées ; comparer cet inventaire au présent dictionnaire.
12. Ajouter des tests de fixtures anonymisées pour chaque famille de documents et des cas de formats PDF natifs/OCR.

## 8. Niveaux de confiance recommandés pour la suite

| Niveau | Définition | Exemple |
|---|---|---|
| A — source directe | Valeur extraite sans transformation significative et vérifiable dans le document | Date de naissance C01 |
| B — normalisée | Valeur extraite puis convertie selon une règle explicite | Trimestres + jours / 90 |
| C — calculée | Résultat obtenu à partir de plusieurs données tracées | Cumuls avant 18 ans |
| D — estimée | Projection ou hypothèse dépendant du futur ou d'une approximation | 4 trimestres/an, date projetée |
| E — manuelle / à confirmer | Saisie nécessaire ou qualification administrative non déductible | Trimestres handicap cotisés, reconnaissance rétroactive |

Ces niveaux sont une proposition de gouvernance pour les prochaines versions ; ils ne sont pas encore implémentés dans l'interface.

## 9. Fichiers examinés

- `index.html` — interface, import PDF/OCR, extracteurs, calculs, contrôles, export.
- `data/rules.json` — référentiel métier et sources.
- `data/modele-donnees.json` — modèle conceptuel normalisé.
- `tests/run-tests.js`, `tests/validate.py` — couverture et validations automatisées.
- `tests/fixtures/*` — exemples fictifs de relevés et CRI.
- `README.md`, `accueil.html`, `CHANGELOG.md` — description fonctionnelle et historique.
- `docs/audit-2026-12-21.md` — audit antérieur V3.4.0, utilisé comme historique et non comme état actuel.

## 10. Conclusion

La V3.5.3 sait déjà extraire automatiquement plusieurs données utiles et produit des calculs transverses. Toutefois, son moteur reste fondé sur des champs de formulaire et des extracteurs ciblés, pas sur une base de carrière exhaustive et normalisée.

Les deux points les plus sensibles sont **la nature des trimestres** (cotisés, assimilés, réputés cotisés) et **la chronologie des périodes** (handicap, services actifs, carrière IEG). Ce sont précisément les informations que les totaux globaux ne permettent pas de reconstituer. La prochaine évolution structurante devrait donc être la mise en place d'un véritable modèle runtime sourcé et daté, avant d'ajouter davantage d'automatismes.
