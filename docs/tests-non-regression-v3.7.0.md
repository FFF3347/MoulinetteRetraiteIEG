# Matrice de tests de non-régression — V3.7.0

**Statut :** critères d'acceptation obligatoires avant branchement du modèle aux calculs.  
**Référence :** tests existants de production et de préversion, à conserver.

## 1. Tests d'intégrité du modèle

| ID | Cas | Résultat attendu |
|---|---|---|
| MOD-001 | Ligne annuelle avec année et total, sans nature | Nature = unknown ; aucun trimestre cotisé créé |
| MOD-002 | Ligne avec nature explicitement cotisée | Allocation cotisée conservée avec observation source |
| MOD-003 | Plusieurs natures dans une même année | Allocations séparées ; aucun écrasement |
| MOD-004 | Période sans date précise | Année ou libellé conservé ; aucune date inventée |
| MOD-005 | Régime absent | regime = unknown |
| MOD-006 | Quantité négative, non numérique ou hors domaine | Validation rejetée avec message compréhensible |
| MOD-007 | Source manquante sur une observation importée | Validation rejetée |
| MOD-008 | Qualification manuelle | Décision historisée ; valeur brute préservée |
| MOD-009 | Retour à « non déterminé » | Ancienne décision conservée dans l'historique |

## 2. Doublons, conflits et rapprochements

| ID | Cas | Résultat attendu |
|---|---|---|
| DUP-001 | Même valeur confirmée par deux PDF | Deux sources conservées, un seul droit compté |
| DUP-002 | Même document importé deux fois | Détection du doublon ou avertissement ; aucun double cumul |
| DUP-003 | Même année/régime/nature/quantité répétée | Rapprochement sans addition automatique |
| DUP-004 | Même année, quantités contradictoires | Conflit signalé ; pas de choix silencieux |
| DUP-005 | Périodes qui se chevauchent | possible-overlap ; pas de cumul tant que non arbitré |
| DUP-006 | Périodes contiguës sans chevauchement | Cumul possible si les autres critères sont validés |
| DUP-007 | Source récente et source ancienne différentes | Arbitrage explicite ; la date seule ne tranche pas |
| DUP-008 | Une source corrigée manuellement | Source et valeur initiale conservées |

## 3. Tests des compteurs

| ID | Cas | Résultat attendu |
|---|---|---|
| CNT-001 | Total tous régimes uniquement | Total assurance éventuellement affiché ; durée carrière longue indéterminée |
| CNT-002 | Cotisés et assimilés distincts | Compteurs distincts et total réconciliable |
| CNT-003 | Trimestres réputés cotisés | Pris en compte uniquement selon règles versionnées |
| CNT-004 | Bonification active | Compteur séparé ; pas d'ajout implicite aux cotisés carrière longue |
| CNT-005 | Enfants sans attribution personnelle établie | Aucun trimestre admissible ajouté |
| CNT-006 | Enfants déjà inclus dans le total | Pas de double comptage |
| CNT-007 | Durée inconnue non nulle | Complétude insuffisante clairement indiquée |
| CNT-008 | Somme des allocations incompatible avec le total source | Anomalie signalée ; aucune correction automatique |
| CNT-009 | Valeur zéro explicitement documentée | Distinguée d'une donnée absente |
| CNT-010 | Valeur non renseignée | Distinguée d'un zéro confirmé |

## 4. Tests de règles et dispositifs

### Carrière longue

- CL-001 : le moteur historique et le nouveau moteur donnent le même résultat sur une fixture dont toutes les catégories sont explicitement qualifiées et dont les règles sont identiques.
- CL-002 : remplacer une partie des trimestres cotisés par des trimestres assimilés non admissibles ne doit pas conserver artificiellement la même durée admissible.
- CL-003 : ajouter un trimestre inconnu ne doit jamais augmenter la durée carrière longue.
- CL-004 : les plafonds de catégories assimilées sont appliqués par règle versionnée, avec tests aux bornes juste avant, à et juste après le plafond.
- CL-005 : les bonifications de services actifs ne sont pas ajoutées aux cotisés par défaut.
- CL-006 : une majoration enfant non attribuée personnellement n'augmente pas la durée admissible.
- CL-007 : une donnée contradictoire indispensable bloque la production d'une date ferme.
- CL-008 : une génération ou situation non couverte par le barème retourne un statut non couvert, sans barème de substitution.

### Services actifs IEG

- SA-001 : ancienneté IEG, durée active et bonifications sont trois grandeurs séparées.
- SA-002 : une interruption documentée n'est pas traitée comme une continuité de services.
- SA-003 : les périodes actives sont additionnées sans compter deux fois les chevauchements.
- SA-004 : une bonification ne modifie pas la durée réelle de services actifs.

### Handicap

- HD-001 : RQTH seule et période postérieure au 31/12/2015 ne sont pas transformées en taux d'incapacité ≥50 %.
- HD-002 : date de reconnaissance, taux et période reconnue sont des éléments distincts.
- HD-003 : absence de trimestres cotisés admissibles connus ne produit pas de date de départ.
- HD-004 : l'antériorité CNIEG non reconnue reste exclue du scénario reconnu.
- HD-005 : case de reconnaissance décochée = aucun trimestre antérieur ajouté.
- HD-006 : case cochée sans date ou sans quantité admise = aucun ajout.
- HD-007 : situation de référence inchangée lorsque le scénario rétroactif est modifié.

## 5. Non-régression de l'existant

- NR-001 : conserver tous les tests actuels du moteur d'extraction et des barèmes.
- NR-002 : conserver les tests V3.6.0 de provenance, y compris sources multiples et modification manuelle.
- NR-003 : les calculs de référence V3.5.9 restent identiques tant que le nouveau moteur n'est pas activé.
- NR-004 : les imports C01 multiples, les points NR et les courbes ne régressent pas.
- NR-005 : l'export dossier conserve les champs actuels et identifie clairement les données inconnues.
- NR-006 : aucune donnée de document n'est envoyée vers un serveur.
- NR-007 : les champs historiques restent utilisables et leur migration ne crée aucune qualification juridique.

## 6. Tests ergonomiques et accessibilité

- UX-001 : chaque champ de qualification a un libellé compréhensible et un état « non déterminé ».
- UX-002 : l'utilisateur voit la source et le libellé original sans devoir survoler un élément.
- UX-003 : les erreurs de conflit sont compréhensibles et proposent une action de résolution.
- UX-004 : les étapes principales sont utilisables sur écran mobile étroit.
- UX-005 : navigation clavier et focus visibles sur les actions principales.
- UX-006 : les résultats recalculés sont annoncés aux technologies d'assistance sans lecture excessive.
- UX-007 : le parcours reste utilisable lorsque les bibliothèques OCR ne sont pas disponibles.

## 7. Règle de validation

Aucun branchement du nouveau modèle sur un calcul de départ n'est autorisé tant que :
- tous les tests unitaires et non-régression ne passent pas ;
- les fixtures de référence ont été vérifiées ;
- chaque règle réglementaire appliquée possède une source, une date d'effet et une date de vérification ;
- les écarts ancien/nouveau moteur sont expliqués ;
- les cas ambigus retournent un état explicite plutôt qu'une date ferme ;
- la préversion a été testée sur ordinateur et mobile.

Les tests ne remplacent pas la validation réglementaire. Les jeux de données de test doivent être synthétiques ou anonymisés.
