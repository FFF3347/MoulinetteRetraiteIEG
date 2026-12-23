# V3.7.0 — fiabilisation du modèle de carrière

**Statut :** phase A implémentée en préversion isolée ; aucune règle de liquidation ni aucun calcul de production ne sont modifiés.  
**Branche de conception :** `feature/v3.7.0-career-data-model`  
**Branche phase A :** `feature/v3.7.0-phase-a-model-validator`  
**Référence fonctionnelle :** production V3.5.9 ; préversion V3.6.0-pre1.

## Objectif

Faire évoluer la Moulinette d'un ensemble de champs agrégés vers un modèle de carrière explicite, traçable et vérifiable. Le modèle doit distinguer les durées tous régimes, cotisées, assimilées, réputées cotisées et les bonifications, sans déduire une qualification juridique d'un total brut.

Le chantier vise d'abord la qualité des données. Les dates de départ ne doivent pas devenir plus optimistes du seul fait de l'import ou de la migration.

## Principes non négociables

1. **Aucune inférence juridique silencieuse.** Un libellé ambigu ou un total tous régimes ne devient jamais automatiquement « cotisé » ou « réputé cotisé ».
2. **Séparation des faits et des décisions.** La donnée extraite, son interprétation proposée et la qualification validée par l'utilisateur sont conservées distinctement.
3. **Provenance complète.** Toute donnée importée conserve le document, la méthode, la page si disponible et le libellé source.
4. **Pas de double comptage.** Une même période ou un même droit repris dans plusieurs documents ne peut être additionné deux fois.
5. **Gestion des contradictions.** Deux sources incompatibles produisent un conflit à résoudre, jamais une somme ou un choix silencieux.
6. **Calcul conservateur.** Si une condition nécessaire est inconnue, le résultat est « indéterminé / à vérifier » et non une date présentée comme acquise.
7. **Rétrocompatibilité.** Les données saisies dans les versions précédentes restent consultables ; leur nature inconnue demeure inconnue.
8. **Référence réglementaire versionnée.** Chaque règle exécutée doit être reliée à une source, une date de vérification, une période d'effet et des tests.

## Périmètre fonctionnel

### Inclus

- Modèle structuré des sources, observations, périodes et qualifications.
- Ventilation annuelle des trimestres par régime et nature lorsque le document la permet.
- Conservation du total brut du relevé et des libellés originaux.
- Qualification manuelle explicite, avec date et historique de validation.
- Détection des doublons, chevauchements et contradictions.
- Calcul séparé de la durée totale d'assurance et de la durée admissible à un dispositif donné.
- Restitution de la complétude et du niveau de confiance.
- Extension de la provenance V3.6.0 aux données C01/NR et aux sources confirmant une valeur identique.

### Hors périmètre initial

- Décision automatique de qualification à partir d'un scan ou d'un simple libellé non probant.
- Reconstitution juridique automatique de toutes les carrières multi-régimes.
- Modification de la production ou remplacement des calculs actuels avant validation.
- Automatisation de la liquidation CNIEG.
- Stockage serveur ou transmission des documents personnels.

## Phasage proposé

### Phase A — modèle et validateur (V3.7.0-pre1)

**État :** implémentation en cours sur une branche de préversion isolée.

- Introduire un modèle de données indépendant de l'interface.
- Ajouter un validateur de schéma et de cohérence.
- Représenter les valeurs héritées sans leur attribuer de nature.
- Ajouter des tests de doublons, conflits, chevauchements et totaux.
- Ne pas brancher le nouveau modèle sur les dates de départ.

**Critère de sortie :** les fixtures couvrant les cas nominaux, ambigus et contradictoires sont validées ; les calculs historiques restent identiques.

### Phase B — import et rapprochement (V3.7.0-pre2)

- Relier chaque observation à son document et, si possible, à sa page.
- Importer les lignes annuelles sans leur inventer une nature juridique.
- Proposer un rapprochement entre sources, avec validation explicite.
- Conserver les sources identiques comme confirmations distinctes.
- Présenter les conflits et demander un arbitrage utilisateur.

**Critère de sortie :** aucune donnée importée ne disparaît et aucune valeur contradictoire n'est agrégée silencieusement.

### Phase C — qualification ergonomique (V3.7.0-pre3)

- Ajouter un écran « Vérifier ma carrière ».
- Permettre de qualifier une donnée ou de la laisser « non déterminée ».
- Afficher la source, le libellé original, la période et l'historique.
- Rendre les erreurs et informations manquantes compréhensibles sur mobile.
- Ajouter un indicateur de complétude par dispositif.

**Critère de sortie :** un utilisateur peut comprendre pourquoi un trimestre est compté, non compté ou en attente.

### Phase D — branchement progressif des calculs

- Introduire des fonctions de calcul recevant explicitement la durée admissible et les règles applicables.
- Maintenir un mode comparatif avec le moteur historique.
- Activer un dispositif uniquement lorsque les données nécessaires sont suffisamment qualifiées.
- Afficher les hypothèses, plafonds, exclusions et incertitudes.
- Garder le scénario historique accessible durant la période de comparaison.

**Critère de sortie :** tous les écarts entre ancien et nouveau moteur sont expliqués et couverts par des tests métier validés.

## Garde-fous par dispositif

### Carrière longue

- Ne jamais utiliser le total tous régimes comme substitut automatique aux trimestres cotisés/reputés cotisés admissibles.
- Distinguer les trimestres cotisés, assimilés et réputés cotisés.
- Appliquer les plafonds et règles d'admissibilité par catégorie uniquement dans le moteur réglementaire versionné.
- Conserver les bonifications de services actifs dans un compteur séparé ; elles ne sont pas assimilées automatiquement à des trimestres cotisés carrière longue.
- Les majorations liées aux enfants ne sont prises en compte que si leur attribution personnelle et leur admissibilité sont établies, et sans double comptage.
- Si la ventilation est insuffisante, afficher une estimation conditionnelle ou « calcul non déterminable ».

### Services actifs IEG

- Séparer ancienneté IEG, durée de services actifs et bonifications.
- À terme, représenter les périodes datées et les interruptions ; ne pas déduire une continuité à partir d'un seul cumul.
- Distinguer durée de services et durée d'assurance majorée.

### Handicap

- Séparer RQTH, incapacité permanente, taux reconnu, périodes reconnues et décision CNIEG.
- Une RQTH ne devient jamais automatiquement une incapacité permanente d'au moins 50 %.
- Garder la situation actuelle et l'antériorité reconnue par la commission dans deux scénarios distincts.
- Les trimestres antérieurs ne sont intégrés qu'après saisie explicite de la décision, de la date et des trimestres admis.

## Livrables

- `docs/modele-carriere-v3.7.0.md` : schéma logique et règles d'intégrité.
- `docs/tests-non-regression-v3.7.0.md` : matrice des tests obligatoires.
- Un module de modèle/validation testé, avant toute modification des calculs.
- Un audit comparatif ancien/nouveau moteur avant activation.
- Une documentation utilisateur et technique mise à jour à chaque phase.

## Politique de publication

Chaque préversion est publiée sous `/preview/`. La production V3.5.9 reste inchangée tant que les tests, les contrôles métier et la validation utilisateur ne sont pas terminés. Aucune fusion vers la production n'est implicite.
