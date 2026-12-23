# Historique

## 3.7.0-pre1 — phase A : modèle de carrière et validateur (préversion isolée)
- Ajout de `src/career-model.js` : modèle `career-ieg/1.0`, validation des sources, observations, périodes, ventilations et décisions.
- Ajout de contrôles sur les références, les quantités, les dates, les chevauchements, les doublons et la cohérence année/période.
- Les compteurs qualifiés excluent les données non qualifiées, contestées et les ventilations en doublon ; la durée totale d’assurance reste indéterminée/incomplète sans traitement explicite.
- Ajout de tests dédiés et intégration à la CI. Aucun branchement sur les calculs, aucune modification des pages de production ou de préversion V3.6.0.


## 3.5.9 (21 décembre 2026) — version de production : antériorité handicap reconnue par la commission CNIEG
- Intègre également les sécurisations V3.5.8 sur la carrière longue, les bonifications de services actifs, les trimestres enfants et la distinction ancienneté IEG/durée de services.
- Handicap/RQTH : ajout de la case « Antériorité reconnue par la commission CNIEG », décochée par défaut et à cocher uniquement après décision officielle.
- La période antérieure reconnue et les seuls trimestres effectivement cotisés et admis sont saisis séparément. Ils ne sont ajoutés qu'au scénario testé lorsque la case est cochée et la date de début reconnue renseignée ; aucun trimestre n'est créé automatiquement.
- La situation de référence actuelle reste inchangée, que la case soit cochée ou non. L'état de reconnaissance est visible dans les résultats et le dossier exporté.
- Tests de non-régression : case décochée, case cochée avec date, et case cochée sans date.

## 3.5.8 (21 décembre 2026) — sécurisation des trimestres réputés cotisés (intégrée en production V3.5.9)
- Carrière longue : les bonifications de services actifs ne sont plus présélectionnées dans la durée cotisée ; la variante avec bonifications est explicitement signalée comme à confirmer et n’alimente plus la date de départ de référence.
- Enfants : l’extraction d’une majoration/bonification enfants ne l’ajoute plus automatiquement au total carrière ; alerte anti-double comptage avec le total tous régimes T0 et saisie manuelle des seuls trimestres réputés cotisés non déjà inclus.
- Référentiel : vérification des règles de services actifs, des périodes admissibles et des bonifications à partir des pages CNIEG et du statut IEG sur Légifrance. Signalement d’une contradiction entre deux pages CNIEG concernant le palier carrière longue 1972+ ; le récapitulatif détaillé du tableau 2 reste la référence utilisée.
- Tests de non-régression sur l’absence d’ajout automatique des trimestres enfants et le statut non présélectionné des bonifications.
- Les corrections V3.5.8 ont été intégrées à la production dans la PR #9 (V3.5.9). La préversion `/preview/` a servi à la validation fonctionnelle intermédiaire.
- La CI du commit de fusion de la V3.5.9 est verte : 83 tests moteur, validation HTML/JSON/SVG et contrôle de syntaxe JavaScript ; exécution Actions `50824469019`.


## 3.5.7 (21 décembre 2026) — audit métier
- Carrière longue : correction du palier 20 ans pour les générations à compter de 1972 (62 ans, au lieu de 61 ans et 9 mois appliqués à tort depuis 1971).
- Dates d’âge : calcul des anniversaires avec plafonnement au dernier jour du mois cible, évitant les débordements JavaScript pour les naissances les 29, 30 ou 31.
- Tests de non-régression dédiés aux générations 1971, 1972+, et aux anniversaires de fin de mois.


## 3.5.6 (21 décembre 2026)
- Handicap : correction du barème de trimestres cotisés exigés à partir du tableau CNIEG 2024/13 applicable aux retraites prenant effet depuis le 1er janvier 2025 ; prise en compte des écarts propres à chaque génération (1961 à 1972, puis 1973+).
- Handicap : possibilité de calculer la date d’ouverture à l’âge minimal lorsque tous les trimestres admissibles sont déjà acquis, notamment grâce à des périodes couvertes par une RQTH avant le 1er janvier 2016, sans exiger une date de reconnaissance à 50 % actuelle.
- Tests de non-régression ajoutés sur les générations et âges du barème CNIEG ainsi que sur les situations RQTH historiques.

## 3.5.5 (21 décembre 2026)
- Handicap : ajout d'une date de fin facultative de reconnaissance ≥ 50 %. Si la période prend fin avant l'atteinte projetée de la durée cotisée, aucune date de départ handicap n'est calculée ; l'interface explique le blocage. Sans date de fin, la poursuite de la reconnaissance pendant la projection est explicitement présentée comme une hypothèse.
- Barème handicap : suppression du fallback silencieux à 172 trimestres pour les générations non couvertes par le barème intégré. Le seuil reste vide et un avertissement demande une vérification CNIEG.
- Import PDF : détection du besoin d'OCR page par page. Les pages scannées d'un PDF mixte sont reconnues sans retraiter inutilement les pages déjà textuelles ; le nombre de pages OCR est indiqué.
- Tests de non-régression ajoutés sur les périodes handicap bornées, les générations hors barème et la détection OCR page par page.

## 3.5.4 (21 décembre 2026)
- Correction de la liste « Voie retenue » : les dates calculées dans le simulateur pour un futur poste avec services actifs (50 %/100 %) et pour la voie handicap (reconnaissance ≥ 50 %) sont proposées comme choix de départ.
- Les options de scénario sont actualisées à chaque recalcul, conservées tant que les hypothèses restent valides et regroupées si plusieurs voies aboutissent à la même date.
- Cartographie des données reconstruite à partir du code courant, avec distinction entre données extraites, saisies, calculées, hypothèses et modèle conceptuel.

## 3.5.3 (21 décembre 2026)
- Scénario handicap : lorsqu’une ancienneté des difficultés de santé antérieure à la reconnaissance ≥ 50 % est renseignée, affichage d’une alerte dédiée invitant à demander à la CNIEG une étude des périodes anciennes et de la rétroactivité, sans présumer de leur admission.
- Précision explicite : aucune période ni aucun trimestre antérieur n’est intégré au calcul sans validation de la CNIEG.
- Correctif de l’environnement de tests et tests complémentaires sur la transparence de la démarche rétroactive.

## 3.5.2 (21 décembre 2026)
- Voie handicap : le champ précise qu'il s'agit de l'âge minimal d'ouverture, et non d'une date de départ garantie.
- Résultat détaillé : date d'âge minimal, trimestres requis/déjà acquis/restants, date projetée d'atteinte de la durée, date de reconnaissance et condition déterminante.
- Tests dédiés à la décomposition du calcul et à la date retenue.

## 3.5.1 (21 décembre 2026)
- Tableau de scénarios clarifié : colonnes renommées, distinction entre nouvelle voie et gain réel sur la meilleure date, conclusion synthétique sous le tableau.
- Marge carrière longue affichée dès qu’elle est calculable dans l’une des deux situations.

## 3.5.0 (21 décembre 2026)
- Simulateur « Et si notre situation évolue ? » enrichi : saisie facultative de l’ancienneté des difficultés de santé, de la date de RQTH et de la disponibilité des justificatifs médicaux anciens.
- Analyse automatique distinguant ancienneté médicale, reconnaissance administrative ≥ 50 % et trimestres cotisés recevables ; alerte sur la RQTH seule après le 01/01/2016.
- Piste de saisine de la commission nationale CNIEG présentée comme conditionnelle, sans présumer d’une validation rétroactive. Aucun diagnostic ni donnée médicale détaillée n’est demandé ou conservé.
- Tests de non-régression dédiés aux situations d’évolution de handicap.


## 3.4.0 (21 décembre 2026)
- Handicap : le simulateur exige désormais une saisie distincte des trimestres effectivement cotisés pendant les périodes de handicap reconnues. Le total de carrière tous régimes n'est plus utilisé comme substitut ; la projection future à 4 trimestres/an est explicitée.
- Services actifs : calcul prudent. La durée minimale de services IEG est contrôlée à partir de la date d'entrée (hypothèse de continuité signalée) ; aucune date n'est produite lorsque la chronologie de totalisation des paliers reste indispensable et indisponible. Les paliers 3–12 ans des générations 1975+ ne sont pas extrapolés.
- Le retour CNIEG du 08/12/2026 (cas individuel génération 1979, environ 3,6 ans à 100 %, un an d'anticipation) est conservé dans le référentiel comme cas confirmé, sans être généralisé automatiquement.
- NR : protection contre les régressions avec un seul point ou des abscisses identiques ; pas de projection affichée avec moins de deux points datés.
- Mobile : navigation déplacée dans la colonne latérale afin qu'elle reste accessible lorsque les résultats sont masqués.
- Tests : ajout de tests métier handicap/services actifs/NR/navigation ; suppression d'une validation statique exécutée deux fois dans la CI.
- Documentation et référentiel métier mis à jour. La durée cotisée carrière longue reste une approximation à confirmer (catégories et plafonds de périodes réputées cotisées).

## 3.3.8 (décembre 2026)
- Courbe NR : la projection « récente » passe d'un seuil fixe (2013) à une **fenêtre glissante de 10 ans** (ex. 2016→2026 aujourd'hui).


## 3.3.7 (décembre 2026)
- Nouvelle page d'accueil `accueil.html` (même charte que le README : bannière, badges, utilité, fonctionnalités, utilisation, confidentialité, sources, FAQ), liée depuis le README et le pied de page de l'outil.


## 3.3.6 (décembre 2026)
- Tests de non-régression (`tests/run-tests.js` + fixtures synthétiques) et CI GitHub Actions (validation HTML/JSON/SVG, cohérence des versions, tests moteur).
- CONTRIBUTING.md + template de bug. Accessibilité : bulles « ? » focusables au clavier. Pied de page : version générée depuis META.
- Correction extraction CRI : congés annuels/ancienneté/RTT lus même quand seules 2 valeurs figurent sur la ligne (dernier nombre = solde fin de mois) ; regex enfants resserrée (exige « majoration/bonification » avant « enfants »). Vérifié sur CRI et relevé réels.


## 3.3.5 (décembre 2026)
- Import du relevé de carrière : extraction auto des majorations/bonifications enfants (plafonnées à 2, décret 2026-700) dans le champ « trimestres enfants réputés cotisés » ; alerte de cohérence si aucune ligne enfants trouvée (souvent absente du relevé avant liquidation).
- Documentation : badge version à jour (3.3.5), README complété (extraction auto enfants/RC, barème handicap pré-rempli).


## 3.3.4 (décembre 2026)
- Champ « trimestres enfants réputés cotisés (0 à 2) » : bulle d'aide indiquant où lire la valeur (relevé de carrière, majoration/bonification enfants, plafond 2 trim., décret 2026-700) + entrée FAQ.


## 3.3.3 (décembre 2026)
- Backups locaux des PDF cités (circulaires CNIEG 2024/10, 2024/11, 2024/13) dans `docs/sources/` avec liens « copie locale » dans l'outil, le dossier exporté et le README ; exception `!docs/sources/*.pdf` au .gitignore.


## 3.3.2 (décembre 2026)
- Sources cliquables enrichies dans l'outil (reprises dans le dossier exporté), le README et rules.json : décret 2026-700 (Légifrance), circulaires CNIEG 2024/10, 2024/11, 2024/13, tableau cotisée handicap, Service-public.
- Contrôles de cohérence web effectués le 10/12/2026 : âge légal, carrière longue (paliers 16/18/20/21, 61 a 9 m gén. 1971+), services actifs, durée requise, ouverture du droit, décret 2026-700 (2 trimestres enfants réputés cotisés, effet 01/09/2026) — conformes à l'implémentation.
- rules.json : section parent complétée (décret 2026-700 vérifié).


## 3.3.1 (décembre 2026)
- Barème handicap intégré : le simulateur pré-remplit les trimestres cotisés requis selon l'âge visé (formule A−(61+10×(âge−55)), circ. CNIEG 2024/13, à compter du 01/01/2025) ; modifiable manuellement.
- Textes mis à jour (voie handicap, points à confirmer, FAQ/README).

## 3.3.0 (décembre 2026)
- Performance : pdf.js et Tesseract ne sont plus chargés au chargement de la page mais à la demande (premier import PDF, OCR uniquement pour un scan). L'alerte « hors connexion » s'affiche désormais en cas d'échec de chargement.

## 3.2.9 (décembre 2026)
- Case « Estimer les congés annuels générés pendant le CET (2,25 j/mois) » cochée par défaut.

## 3.2.8 (décembre 2026)
- Unité « h » affichée dans les champs extraits du CRI (congés annuels, ancienneté, RTT, repos compensateurs, CET).

## 3.2.7 (décembre 2026)
- Import CRI : correction régression RC (le texte pdf.js étant une seule ligne, la lecture « par ligne » prenait le dernier nombre de la page). Les lignes RC (libellés « RC HS xx% », « RC heures à xx% », nombre illimité) sont à nouveau sommées correctement, en sommant la dernière valeur de chaque ligne ; testé sur le CRI réel (315,19 h) en extraction pdf.js et OCR.

## 3.2.6 (décembre 2026)
- Import CRI : somme des RC rendue exhaustive — **toute ligne commençant par « RC »** du tableau Soldes RC est prise en compte (nombre de lignes illimité), et non plus une liste fixe de codes.

## 3.2.5 (décembre 2026)
- Correction import CRI : les repos compensateurs sont désormais **sommés sur toutes les lignes RC** (HS 150 %, 175 %, 200 %, 225 %, heures à 100 %), et non plus sur les 2 premières lignes uniquement.

## 3.2.4 (décembre 2026)
- Checklist des documents attendus (C01, relevé de carrière, CRI, CET, MDPH) cochée au fil des imports.
- Lien « Voir les résultats ↓ » après l'import (bascule aussi en étape « Résultats » sur mobile).

## 3.2.3 (décembre 2026)
- UX mobile : navigation par étapes (1 · Documents → 2 · Profil → 3 · Résultats), résultats accessibles en un appui.
- Bouton de bascule clair/sombre (le thème système reste suivi par défaut).
- Simulateur de scénarios repliable, rouvert automatiquement s'il est utilisé.
- Longues notes remplacées par des bulles « ? » (texte complet au survol).

## 3.2.2 (décembre 2026)
- UX : carte « Date de départ retenue » en tête des résultats (voie la plus précoce, âge atteint).
- Champs avancés repliés par défaut (bonifications, trimestres avant 16–21 ans en ligne compacte, enfants, handicap, congés/CET avec résumé dynamique).

## 3.2.1 (décembre 2026)
- Correction de la note de version dans les sources (3.2.1).
- Liens des portails internes ajoutés aux sources : C01 et CET (myElectricNetwork, Ma situation RH), extrait CRI (GTA).
- Message explicite si les bibliothèques PDF/OCR ne peuvent pas être chargées (hors connexion) : saisie manuelle toujours possible.
- Licence CC BY-NC 4.0 (fichier LICENSE).

## 3.2 (décembre 2026)
- Services actifs : paliers de 1 an par tranche de 3 ans pour les générations 1975 et suivantes (palier 1 confirmé par la CNIEG), simulateur adapté.
- La CNIEG applique la date d'ouverture de droit la plus favorable.

## 3.1 (novembre 2026)
- Barème de la carrière longue conforme au tableau CNIEG (paliers 16, 18, 20 et 21 ans, 61 ans et 9 mois pour la génération 1971 et suivantes).
- Durée requise renseignée selon la génération ; trimestres enfants (décret n° 2026-700).
- Contrôle des sources du 27/11/2026.

## 3.0
- Contrôles de cohérence entre documents, dossier A4 exportable, numéro de version et date de vérification des règles.

## 2.x
- Import automatique des PDF (détection du type, OCR), départ au 1er du mois, bonus pré-retraite (barème e-VD), jours fériés, courbe du NR avec projection, simulateur de scénarios.

## 1.0
- Saisie guidée, voies de départ, fin de carrière.
