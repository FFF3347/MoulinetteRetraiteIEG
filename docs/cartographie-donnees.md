# Cartographie des données — Moulinette retraite IEG

- **Version applicative analysée :** 3.5.9 (production)
- **Branche de référence :** `main`
- **Commit de référence :** `0a4bcd097cfe4b244818ed0bc70dff861a209f85` (fusion de la PR #9)
- **État :** cartographie relue après intégration des correctifs V3.5.8 et V3.5.9
- **Date de reconstruction :** 21 décembre 2026
- **Méthode :** ré-inventaire direct du HTML, des identifiants de champs, des fonctions JavaScript, des extracteurs PDF/OCR, des flux de calcul, des tests, du référentiel métier et du modèle JSON. La cartographie décrit le comportement réellement exécuté, pas le comportement souhaité.
- **Périmètre :** données lues, saisies, transformées, calculées, affichées et exportées. Cette cartographie n'est pas une validation juridique des règles de retraite.

> **Convention essentielle :** une donnée « automatique » est effectivement extraite ou calculée par le code. Une donnée présente dans `data/modele-donnees.json` ou `data/rules.json` n'est pas nécessairement utilisée par le moteur.

## 1. Architecture réelle et circulation des données

Le moteur est une application statique, sans serveur métier ni base de données. Le flux réel est :

1. **Entrée** — l'utilisateur dépose des PDF ou renseigne directement les champs de l'interface.
2. **Lecture locale** — PDF.js extrait le texte de chaque page. `needsOcrPage()` compte les caractères alphanumériques ; sous 40 caractères, la page est classée comme probablement scannée. Si au moins une page est concernée, Tesseract.js est chargé et ne traite que ces pages. Les pages textuelles sont conservées sans OCR inutile.
3. **Typage** — `typ()` classe le document en C01, relevé de carrière, CRI, CET ou MDPH. Un type inconnu n'est pas exploité.
4. **Extraction** — `ext(type, texte, objetTemporaire)` applique des motifs propres à chaque document.
5. **Application** — `appl()` reporte les valeurs disponibles dans les champs HTML, leur ajoute une classe visuelle `auto`, complète les métadonnées `DOCS` et les séquences C01 `C01S`.
6. **Calculs** — `calc()`, `sim()`, `nr()`, `chk()` et `fin()` produisent les voies de départ, comparaisons, courbes, alertes et estimations de fin de carrière.
7. **Sortie** — affichage, impression ou génération d'un dossier A4 anonymisé via `exportDossier()`.

### Stockage runtime effectivement observé

| Structure | Contenu | Durée / rôle |
|---|---|---|
| Champs DOM | Profil, hypothèses, paramètres, soldes et dates | Source de vérité pendant la session |
| Objet temporaire d'import | Valeurs extraites d'un ou plusieurs PDF | Agrège les résultats avant `appl()` |
| `DOCS` | Métadonnées par document : dates, totaux et alertes d'extraction | Contrôles de cohérence |
| `C01S` | Fiches C01 indexées par contrat, points NR et métadonnées | Courbe NR et contrôles |
| `ov` | Corrections manuelles des jours calculés, indexées par source | Recalcul de fin de carrière |
| `voieBaseRows` / `scenarioVoies` | Options de départ issues du calcul de référence et des scénarios | Construction dynamique de « Voie retenue » |

**Il n'existe pas d'objet carrière normalisé unique alimentant tous les calculs.** Le code travaille surtout avec les champs du formulaire et quelques objets JavaScript. Les documents ne sont pas envoyés à un serveur et aucune persistance applicative n'est implémentée. Les bibliothèques PDF/OCR sont toutefois chargées depuis un CDN à la demande.

## 2. Inventaire des documents et des extractions

| Document | Détection par `typ()` | Valeurs extraites par `ext()` | Affectation / usage | Limites réelles |
|---|---|---|---|---|
| Fiche carrière C01 | « Fiche C01 » ou « Déroulement de carrière » | Date de naissance, date d'entrée IEG, suffixe contrat, unité textuelle, points NR datés, NR d'en-tête, date d'édition | `nais`, `entree`, `C01S`; courbe NR et cohérence | Ne reconstitue pas l'historique complet des emplois, catégories, taux actifs, interruptions ou quotités. |
| Relevé de carrière tous régimes | « Relevé de carrière » | Total trimestres + jours ; trimestres par année ; bonifications services actifs CNIEG ; majorations/bonifications enfants ; périodes datées avec taux ; dates d'édition et d'affiliation | `T0`, `an`, `t16/t18/t20/t21`, `bon`, `enf`, `sa`, `DOCS.rel` | Les lignes annuelles ne ventilent pas de façon fiable les trimestres cotisés, assimilés et réputés cotisés. |
| Extrait GTA / CRI | « Compte rendu individuel » ou « Éléments variables de temps » | Soldes fin de mois CA, ancienneté, RTT ; lignes RC reconnues et sommées ; date d'édition | `CA`, `ANC`, `RTT`, `RC`, `DOCS.cri` | Extraction par motifs textuels ; le document peut être provisoire et ne représente qu'un mois. |
| Relevé CET | « Votre situation au » et « ÉPARGNE TEMPS » | Dernière ligne numérique candidate heures/jours ; ratio horaire ; date de situation si format reconnu | `CET`, `hh`, `DOCS.cet` | Pas de reconstitution fiable des compartiments, opérations, abondements, montants en euros ou règles de monétisation. |
| Notification MDPH | « MDPH », « CDAPH » ou « Maison Départementale » | Détection d'une attribution de RQTH ; détection d'un taux explicitement inférieur à 50 % | `rq`, `tx` | Les dates de validité et le taux ≥50 % ne sont pas extraits de manière générale. La date de reconnaissance ≥50 % reste à saisir. |

### 2.1 C01 — contenu conservé

Chaque C01 est ajouté à `C01S` avec son suffixe de contrat, son unité textuelle, ses dates, son NR d'en-tête et ses points NR. Les points sont fusionnés chronologiquement. Si plusieurs valeurs sont présentes pour une même période, le code conserve la plus élevée.

La courbe NR :
- nécessite au moins deux points datés distincts ;
- trace l'historique consolidé ;
- calcule une tendance générale et une tendance récente sur une fenêtre glissante de dix ans ;
- projette ces tendances à 60, 62 et 64 ans.

La projection est mathématique et indicative, pas un engagement RH.

### 2.2 Relevé de carrière — transformations

- Le total « trimestres et jours » est converti en trimestres décimaux : trimestres + jours / 90.
- Les motifs annuels `AAAA N trim.` alimentent un dictionnaire `yrs`.
- Les cumuls avant 16, 18, 20 et 21 ans sont reconstruits à partir des seules lignes annuelles et de la date de naissance.
- Les bonifications de services actifs sont isolées dans `bon`.
- Les lignes enfants repérées par les mots « majoration/bonification » et « enfants » sont additionnées, puis plafonnées à deux trimestres dans `enf`.
- Les périodes avec deux dates et deux taux en pourcentage alimentent une estimation de `sa`, pondérée par le taux extrait.

**Limite déterminante :** l'année et le nombre de trimestres ne disent pas, à eux seuls, si les trimestres sont cotisés, assimilés ou réputés cotisés. Le moteur ne sait donc pas déduire `shq` du relevé annuel.

### 2.3 CRI et CET — transformations

- Pour CA, ancienneté et RTT, le parseur retient le dernier nombre de la séquence reconnue comme solde de fin de mois.
- Les lignes RC qui correspondent au motif d'extraction sont parcourues et leur dernière valeur numérique est additionnée.
- Le CET est recherché dans les séquences numériques heures/jours/montant. Le dernier triplet admissible est retenu ; le ratio heures/jours peut alimenter `hh` si sa valeur est comprise dans l'intervalle prévu par le code.
- Les heures sont converties en jours lors du calcul de fin de carrière avec les paramètres horaires.

Ces méthodes sont dépendantes de la mise en page et des libellés des documents. Une extraction verte doit être vérifiée par l'utilisateur.

## 3. Dictionnaire des champs de saisie

### 3.1 Profil et durée d'assurance

| ID | Libellé / sens | Origine | Utilisation |
|---|---|---|---|
| `nais` | Date de naissance | C01 ou saisie | Génération, âges et barèmes |
| `entree` | Date d'entrée IEG | C01 ou saisie | Ancienneté IEG, services actifs et contrôles |
| `sa` | Années de services actifs | Estimation du relevé ou saisie | Voie services actifs |
| `T0` | Trimestres enregistrés tous régimes | Relevé ou saisie | Durée d'assurance et projections |
| `an` | Dernière année complète du relevé | Relevé ou saisie | Arrêt des données et projections |
| `dar` | Durée d'assurance requise | Barème générationnel, modifiable | Seuil de durée |
| `bon` | Bonifications services actifs | Relevé ou saisie | Variante avec/sans bonifications |
| `bonOK` | Inclure les bonifications dans la variante | Case cochée par défaut | Hypothèse de calcul |
| `t16`, `t18`, `t20`, `t21` | Trimestres avant âges repères | Cumul automatique des lignes annuelles ou saisie | Début précoce carrière longue |
| `enf` | Trimestres enfants réputés cotisés (0 à 2) | Extraction du relevé ou saisie | Ajout à la durée carrière longue |

### 3.2 Scénarios

| ID | Libellé / sens | Origine | Utilisation |
|---|---|---|---|
| `sst` | Date de début du futur poste testé | Saisie | Début de période projetée |
| `stx` | Taux de services actifs du futur poste (0, 50 ou 100 %) | Saisie | Pondération de la période future |
| `senf` | Trimestres enfants supplémentaires (0 à 2) | Saisie | Hypothèse alternative de carrière longue |
| `shd` | Date de début de reconnaissance d'un taux ≥50 % | Saisie | Début de période handicap reconnue dans le scénario |
| `she` | Date de fin de reconnaissance ≥50 % | Saisie facultative | Limite la projection de trimestres cotisés à la période reconnue ; vide = continuité supposée |
| `shq` | Trimestres déjà cotisés pendant une période de handicap reconnue | Saisie manuelle | Base de durée cotisée handicap |
| `hage` | Âge minimal handicap testé | Sélecteur | Seuil d'âge |
| `srq` | Trimestres cotisés requis selon barème | Pré-rempli uniquement si `DARG()` couvre la génération ; sinon vide et avertissement | Seuil de durée handicap |
| `hstart` | Début connu des difficultés de santé | Saisie | Analyse informative d'une éventuelle étude rétroactive |
| `hrqth` | Début de RQTH | Saisie | Analyse informative, notamment RQTH seule après 2016 |
| `hevidence` | Disponibilité de justificatifs médicaux anciens | Saisie | Oriente les messages d'accompagnement |
| `hevolution` | Zone de restitution de l'analyse handicap | Calcul | Messages d'information, sans décision administrative |
| `dosH` | Inclure les éléments handicap dans le dossier exporté | Case d'affichage | Contrôle du contenu exporté |

### 3.3 Temps et fin de carrière

| ID | Libellé / sens | Origine | Utilisation |
|---|---|---|---|
| `hc` | Heures par jour pour congés | Valeur par défaut / saisie | Conversion heures en jours |
| `hh` | Heures par jour pour CET | Estimation CET ou saisie | Conversion CET en jours |
| `dsol` | Date des soldes GTA | Saisie | Date de référence des soldes |
| `CA` | Congés annuels en heures | CRI ou saisie | Jours à poser |
| `ANC` | Congés d'ancienneté en heures | CRI ou saisie | Jours à poser |
| `RTT` | Réduction horaire due en heures | CRI ou saisie | Jours à poser |
| `RC` | Repos compensateurs en heures | CRI ou saisie | Jours à poser |
| `CET` | CET total à poser en heures | CET ou saisie | Jours à poser |
| `alsace` | Calendrier Alsace-Moselle | Case | Jours fériés supplémentaires |
| `cag` | Estimer les congés générés pendant le CET | Case cochée par défaut | Estimation complémentaire |
| `voie` | Voie/date sélectionnée | Calcul de référence + scénarios + choix utilisateur | Alimente la date de départ |
| `dep` | Départ en inactivité envisagé | Sélection ou saisie | Calendrier de fin de carrière |
| `dem` | Date d'envoi de la demande | Saisie ou date recommandée | Bonus pré-retraite |
| `ov_*` | Jours retenus par source | Saisie dynamique | Correction manuelle des jours calculés |

### 3.4 Paramètres et éléments d'interface notables

| ID | Rôle |
|---|---|
| `fi`, `dz`, `fl`, `ckl` | Import PDF, zone de dépôt, liste des fichiers et checklist |
| `s1`, `s2`, `s3`, `mnav` | Navigation par étapes |
| `res`, `herores`, `nrres`, `simres`, `fin` | Zones de résultats |
| `chk`, `chkc` | Contrôles de cohérence |
| `simDet` | Ouverture/fermeture du simulateur |
| `sidebarResizer`, `sideToggle` | Redimensionnement et repli du panneau latéral |
| `thb` | Bascule de thème |
| `dossier` | Conteneur du dossier A4 imprimable |
| `vfoot`, `ver` | Version affichée |

## 4. Données calculées et règles de dépendance

| Résultat | Entrées principales | Fonction / traitement | Limite |
|---|---|---|---|
| Âge légal | `nais`, `T0`, `dar`, `an` | Barème générationnel ; projection future à 4 trimestres/an | Hypothèse de continuité |
| Carrière longue | `nais`, `t16/t18/t20/t21`, `T0`, `bon`, `bonOK`, `enf`, `dar`, `an` | Seuil de début précoce ; variantes avec/sans bonifications et projection | `T0` ne distingue pas toutes les natures de trimestres ni les plafonds |
| Services actifs | `sa`, `entree`, génération ; `sst/stx` en scénario | Ancienneté IEG minimale, âge de référence et période future pondérée | Chronologie historique des paliers et interruptions incomplète |
| Handicap | `shd`, `hage`, `srq`, `shq` | Date finale = condition la plus tardive entre âge minimal, durée cotisée projetée et reconnaissance | `shq` et reconnaissance sont manuels ; projection future à 4 trimestres/an |
| Étude rétroactivité handicap | `hstart`, `hrqth`, `shd`, `hevidence` | Messages d'information et recommandation de demander une étude à la CNIEG | Ne reconnaît aucune période et n'ajoute aucun trimestre |
| Courbe NR | Points NR des C01, dates, âge | Consolidation, régressions et projections 60/62/64 | Exige au moins deux points datés |
| Contrôles | `DOCS`, `C01S`, dates, totaux | Fraîcheur, cohérence inter-documents, trous de C01, écarts de totaux | Contrôles heuristiques |
| Jours à poser | `CA/ANC/RTT/RC/CET`, `hc/hh`, `dep/dem`, options | Conversion, congés générés pendant CET, bonus et jours ouvrés/fériés | Hypothèses e-VD/RH à confirmer |
| Dossier A4 | Résultats, paramètres et sources | Construction HTML imprimable anonymisée | Les champs et résultats affichés restent à contrôler |

### 4.1 Construction de « Voie retenue » — comportement V3.5.4

Avant le correctif, la liste déroulante était reconstruite uniquement à partir des voies datées de la situation de référence (`rows` dans `calc()`). Les dates calculées par `sim()` étaient visibles dans le tableau comparatif, mais absentes de la liste.

Depuis la V3.5.4 :
- `voieBaseRows` conserve les options datées de la situation de référence ;
- `scenarioVoies` conserve les dates calculées pour le poste futur avec services actifs et pour le handicap reconnu à 50 % ou plus ;
- `voieOptionsMarkup()` fusionne les options et regroupe les libellés lorsque plusieurs voies ont la même date ;
- `refreshVoieOptions()` reconstruit la liste en préservant la sélection si la date reste disponible ;
- les options de scénario sont recalculées à chaque actualisation des hypothèses.

Une option de scénario n'est proposée que si le scénario concerné dispose effectivement d'une date calculée. Une RQTH seule ne génère pas une date handicap.

## 5. Données qui ne sont volontairement pas automatisées

### Handicap — `shq`

Le nombre de trimestres cotisés pendant une période de handicap reconnue reste manuel. Le code ne le déduit ni de `T0`, ni des lignes annuelles, ni des trimestres avant 16–21 ans. La date de fin `she` est facultative : si elle est renseignée, `handicapDetail()` bloque le calcul lorsque la durée cotisée projetée ne peut pas être atteinte avant cette fin. Si elle est vide, la poursuite de la reconnaissance pendant la projection est une hypothèse explicitement affichée. `HBAR()` reprend le tableau CNIEG 2024/13 applicable depuis 2025, génération par génération ; aucun fallback arbitraire n'est utilisé. Si les trimestres admissibles sont déjà tous acquis, une date peut être calculée sans renseigner une reconnaissance ≥50 % future. Il faut croiser :
- les périodes administrativement reconnues ;
- les périodes réellement cotisées ;
- les justificatifs et relevés disponibles.

La date de début des difficultés de santé n'est pas une date de reconnaissance administrative. La démarche de rétroactivité proposée par l'outil est une demande d'étude à la CNIEG, pas une reconnaissance automatique.

### Services actifs

Les périodes historiques détaillées et les dates exactes de totalisation des paliers ne sont pas systématiquement disponibles. Pour certaines générations, le moteur s'abstient de calculer une date lorsque la chronologie nécessaire manque. Le scénario futur applique une projection à partir de la date et du taux saisis ; elle reste une hypothèse.

### Carrière longue

Le relevé fournit un total tous régimes et des cumuls annuels, mais pas une ventilation exhaustive des trimestres cotisés, assimilés et réputés cotisés par catégorie. La durée carrière longue calculée reste donc à confirmer avec la CNIEG.

## 6. Référentiels JSON : rôle et écart avec le runtime

### `data/rules.json`

Ce fichier documente les règles, les sources et un indicateur de vérification. Il sert de référentiel de maintenance, mais **n'est pas chargé dynamiquement par `index.html`**. Les formules exécutées sont dans le JavaScript embarqué de `index.html`. Une modification du JSON ne modifie donc pas les calculs.

### `data/modele-donnees.json`

Ce fichier est un modèle conceptuel normalisé avec des exemples fictifs : personne, enfants, RQTH, périodes IEG, relevé par année/régime, bonifications, CET détaillé, hypothèses et contrôle.

**Écart important :** son en-tête affirme que les extracteurs et la saisie manuelle produisent le même objet, mais ce n'est pas le fonctionnement constaté. Le runtime n'instancie pas ce modèle complet et ne conserve pas toutes ses propriétés. Plusieurs informations du modèle (ventilation par régime, périodes détaillées, compartiments CET, provenance et confiance champ par champ) ne sont pas extraites ou exploitées par le moteur actuel.

## 7. Contrôles, tests et confidentialité

- `tests/run-tests.js` exécute des tests moteur sans navigateur complet, avec des stubs DOM et des fixtures synthétiques.
- Les fixtures présentes couvrent notamment un exemple CRI, un relevé de carrière avec enfants et un relevé sans ligne enfants.
- Les tests vérifient les barèmes, extractions, projections, services actifs, handicap, analyse de rétroactivité, comparaison des scénarios, navigation mobile, options de « Voie retenue », périodes handicap bornées, générations hors barème et détection du besoin d'OCR par page.
- `tests/validate.py` contrôle la structure HTML, les JSON, SVG, versions, liens locaux et quelques invariants d'interface.
- Les documents PDF sont lus localement. Les scripts PDF.js/Tesseract sont téléchargés depuis cdnjs à la demande ; Tesseract ne traite que les pages dont le texte extrait compte moins de 40 caractères alphanumériques. Aucune transmission des PDF vers un service d'extraction n'est prévue.
- Aucun stockage applicatif persistant n'est implémenté. Le dépôt ne doit pas recevoir de documents personnels.

## 8. Traçabilité des valeurs importées — préversion V3.6.0\n\nLa préversion V3.6.0 introduit une première couche de provenance en mémoire pour les champs alimentés par les PDF : fichier d'origine, type de document, méthode (texte PDF ou OCR) et nombre de pages OCR lorsque connu. La provenance est consultable dans un panneau dédié et au survol du champ (elle est aussi exposée à l'accessibilité via `aria-description`). Si l'utilisateur modifie ensuite la valeur, l'interface conserve la source initiale et indique que la valeur a été modifiée manuellement. Plusieurs sources peuvent être associées au même champ. Ces métadonnées restent dans la session du navigateur : elles ne sont ni exportées, ni persistées, ni transmises.\n\nCette première étape améliore la traçabilité, mais ne qualifie pas encore juridiquement les trimestres par nature, régime, période et catégorie. Elle ne modifie aucun calcul de retraite.\n\n## 9. Lacunes et priorités de fiabilisation

1. **Priorité critique — nature des trimestres :** structurer les trimestres cotisés, assimilés et réputés cotisés par régime, période et catégorie ; conserver la source de chaque donnée.
2. **Handicap :** construire une aide de rapprochement entre périodes reconnues et périodes cotisées pour fiabiliser `shq`, sans automatiser une reconnaissance administrative.
3. **Services actifs :** extraire les périodes successives, taux, interruptions, catégories et dates de totalisation des paliers depuis les documents pertinents.
4. **C01 :** extraire l'historique professionnel structuré (dates, emplois, catégories, taux, interruptions) au-delà des points NR.
5. **MDPH :** extraire les décisions, taux exacts et dates de validité, tout en conservant la référence de la décision.
6. **CRI :** conserver chaque ligne source, libellé, valeur et date de situation avant agrégation.
7. **CET :** distinguer les compartiments monétisable, non monétisable, abondement, heures, jours et euros ; tracer les opérations.
8. **Architecture runtime :** introduire un modèle de données unique avec valeur source, valeur normalisée, valeur calculée ou hypothèse, provenance, page/zone, méthode d'extraction, confiance et validation utilisateur.
9. **Génération documentaire :** produire automatiquement l'inventaire des identifiants HTML, variables consommées par les fonctions et dépendances, puis comparer ce résultat au présent document.
10. **Tests :** ajouter des fixtures anonymisées pour chaque type de document, plusieurs formats natifs/OCR et les cas limites de mise en page.

## 10. Fichiers examinés

- `index.html` — interface, import PDF/OCR, extracteurs, moteur, contrôles et export.
- `data/rules.json` — référentiel métier documentaire.
- `data/modele-donnees.json` — modèle conceptuel normalisé, non instancié par le runtime.
- `tests/run-tests.js`, `tests/validate.py` et `tests/fixtures/*` — tests et fixtures.
- `README.md`, `accueil.html`, `CHANGELOG.md` — documentation utilisateur et historique.
- `docs/architecture.svg` — schéma général d'architecture.
- `docs/audit-2026-12-17.md`, `docs/audit-2026-12-21.md` — audits antérieurs, utilisés comme contexte historique et non comme substitut à l'analyse du code courant.

## 11. Conclusion

La V3.5.4 extrait automatiquement plusieurs données utiles et produit des projections transverses, mais le moteur demeure une application à champs de formulaire et extracteurs ciblés. Il ne dispose pas encore d'une carrière normalisée, exhaustive et sourcée par période.

Les risques les plus importants restent la **nature juridique des trimestres**, la **chronologie des périodes de services actifs** et le **rapprochement entre périodes reconnues et périodes cotisées pour le handicap**. Les totaux globaux ne permettent pas de reconstituer ces informations. La prochaine évolution structurante devrait porter sur la traçabilité et la normalisation des données avant d'ajouter de nouveaux automatismes.
