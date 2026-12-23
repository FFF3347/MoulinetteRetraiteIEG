# Modèle de données carrière — V3.7.0

**Statut :** spécification cible, non encore implémentée.  
**But :** conserver les faits de carrière sans confondre extraction documentaire, interprétation et qualification réglementaire.

## 1. Vue d'ensemble

Le modèle est composé de cinq ensembles liés :

1. **SourceDocument** : fichier importé et ses métadonnées.
2. **Observation** : donnée brute relevée dans le document.
3. **CareerPeriod** : période ou ligne annuelle normalisée, sans qualification forcée.
4. **QuarterAllocation** : ventilation déclarée/validée des trimestres par année, régime et nature.
5. **QualificationDecision** : validation explicite par l'utilisateur ou décision officielle, avec provenance.

Aucun ensemble ne remplace le document source. Les données brutes doivent rester consultables.

## 2. Schéma logique indicatif

### SourceDocument

| Champ | Type | Règle |
|---|---|---|
| id | string | Identifiant stable de session |
| filename | string | Nom d'origine, non utilisé comme preuve |
| documentType | enum | relevé, C01, CRI, CET, MDPH, autre, inconnu |
| extractionMethod | enum | pdf-text, ocr, manual |
| pageCount | number? | Nombre de pages si disponible |
| importedAt | ISO date-time | Date d'import locale |
| fingerprint | string? | Empreinte locale facultative pour reconnaître un même fichier |
| privacyScope | enum | session-only |

### Observation

| Champ | Type | Règle |
|---|---|---|
| id | string | Identifiant stable |
| sourceDocumentId | string | Référence obligatoire |
| pageNumber | number? | Page source si connue |
| sourceLabel | string | Libellé original exact |
| rawValue | string | Valeur brute telle que lue |
| normalizedValue | object? | Valeur structurée, sans statut juridique implicite |
| extractionStatus | enum | extracted, low-confidence, failed, manual |
| confidence | number? | Score technique facultatif, jamais présenté comme certitude juridique |

### CareerPeriod

| Champ | Type | Règle |
|---|---|---|
| id | string | Identifiant stable |
| startDate | date? | Facultatif si seule l'année est connue |
| endDate | date? | Facultatif si seule l'année est connue |
| calendarYear | number? | Année de rattachement si ligne annuelle |
| regime | enum/string | régime explicitement connu ou unknown |
| sourceObservationIds | string[] | Une ou plusieurs observations |
| sourceDescription | string | Libellé source conservé |
| overlapStatus | enum | clear, possible-overlap, conflict, unresolved |
| validationStatus | enum | unreviewed, user-confirmed, officially-confirmed, disputed |

Une période peut être datée précisément ou seulement rattachée à une année. Le modèle ne doit pas fabriquer de dates de début/fin pour une simple ligne annuelle.

### QuarterAllocation

| Champ | Type | Règle |
|---|---|---|
| id | string | Identifiant stable |
| careerPeriodId | string | Référence à une période |
| calendarYear | number | Année de rattachement |
| regime | string | Régime concerné ou unknown |
| category | enum | cotised, assimilated, reputed-cotised, non-cotised, unknown |
| subCategory | string? | Ex. maladie, chômage, service national, enfant, autre |
| quantity | number | Valeur décimale uniquement si le document et la règle l'autorisent ; sinon entier |
| eligibilityTags | string[] | Tags de règles, jamais calculés par simple intuition |
| qualificationStatus | enum | unclassified, proposed, user-confirmed, officially-confirmed, disputed |
| decisionId | string? | Décision qui justifie la qualification |
| insuranceTreatment | enum? | included, excluded ou unknown ; doit être explicitement renseigné avant de calculer la durée totale d’assurance |

**Important :** `category=unknown` est une valeur normale et attendue. Elle ne doit pas être convertie en `cotised` par défaut.

### QualificationDecision

| Champ | Type | Règle |
|---|---|---|
| id | string | Identifiant stable |
| targetId | string | Période ou allocation visée |
| decisionType | enum | user-classification, official-decision, correction, rejection |
| categoryBefore | string | État précédent |
| categoryAfter | string | État retenu |
| rationale | string | Motif explicite |
| evidenceObservationIds | string[] | Justificatifs liés |
| decidedAt | ISO date-time | Date de décision |
| decidedBy | enum | user, official-document |
| effectiveDate | date? | Date d'effet si elle existe dans la décision |

## 3. Compteurs calculés — jamais saisis comme une vérité unique

Le moteur doit calculer séparément, pour une période de référence et un dispositif donné :

- `totalInsuranceDuration` : durée totale d'assurance selon les règles applicables ;
- `cotisedDuration` : durée cotisée qualifiée ;
- `assimilatedDuration` : durée assimilée qualifiée ;
- `reputedCotisedDuration` : durée réputée cotisée admissible ;
- `eligibleDuration[scheme]` : durée admissible pour un dispositif, après application des règles et plafonds ;
- `activeServiceDuration` : durée de services actifs ;
- `activeServiceBonuses` : bonifications correspondantes ;
- `childRelatedRights` : droits liés aux enfants, avec attribution et régime ;
- `unknownDuration` : durée dont la nature n'est pas établie.

Chaque compteur doit retourner aussi :
- son périmètre ;
- les allocations incluses et exclues ;
- les plafonds appliqués ;
- les règles et versions utilisées ;
- les conflits et données manquantes.

## 4. Doublons et rapprochement

- Deux observations identiques provenant de deux fichiers différents restent deux sources de preuve, mais ne deviennent pas deux droits.
- Une même période identifiée dans plusieurs documents est rapprochée par régime, année, dates, libellé et quantité.
- Une collision incertaine est marquée `possible-overlap` et exclue du cumul automatique tant qu'elle n'est pas arbitrée.
- Des lignes qui se chevauchent ne sont pas automatiquement additionnées.
- Un document plus récent ne remplace pas automatiquement un document ancien : la nature du document et son statut doivent être examinés.
- Toute correction manuelle conserve la valeur initiale, la source initiale et l'historique de modification.

## 5. Données héritées V3.5.x / V3.6.0

| Champ historique | Migration |
|---|---|
| T0 — trimestres tous régimes | Observation de total agrégé ; nature non ventilée |
| bon — bonifications actives | Compteur de bonifications distinct ; jamais converti en cotisé |
| enf — trimestres enfant | Droit séparé ; attribution et admissibilité à confirmer |
| t16/t18/t20/t21 | Jalons de début d'activité ; conserver la valeur et sa source, sans la confondre avec le total cotisé |
| sa — années actives | Cumul historique ; périodes détaillées inconnues |
| shq / hretroq | Scénario handicap existant conservé séparément ; aucune conversion en allocations de carrière sans justificatif |
| données C01 / NR | Observations de rémunération/NR ; ne constituent pas à elles seules des trimestres de retraite |

La migration est non destructive. Les champs historiques restent consultables et leur sens est documenté. Aucun trimestre inconnu n'est requalifié automatiquement.

## 6. Contrat du moteur de règles

Une fonction de calcul ne doit plus recevoir un unique total générique pour plusieurs dispositifs. Elle reçoit un objet explicite, par exemple :

```js
{
  scheme: "long-career",
  asOfDate: "YYYY-MM-DD",
  durations: {
    cotised: { value: 0, status: "known" },
    reputedCotised: { value: 0, status: "known" },
    unknown: { value: 0, status: "present" }
  },
  ruleset: {
    id: "cnieg-long-career",
    version: "YYYY-MM",
    sources: []
  }
}
```

Le contrat ci-dessus est illustratif. Les valeurs et la règle ne doivent pas être codées en dur à partir de cet exemple.

Si une donnée indispensable est inconnue, le résultat doit contenir un statut explicite tel que `insufficient-data`, et ne pas produire une date ferme.

## 7. Confidentialité

Le modèle reste local au navigateur. Les identifiants sont propres à la session. Pas de transmission ni de persistance automatique. Toute future sauvegarde doit être un export local déclenché par l'utilisateur, avec avertissement sur la sensibilité du fichier.


## 8. Implémentation de la phase A

Le module `src/career-model.js` implémente le schéma `career-ieg/1.0`, le validateur et un résumé descriptif sans barème réglementaire. Les traitements d'assurance ne sont additionnés que lorsque les allocations confirmées portent une décision explicite `included` ou `excluded`. Les allocations inconnues, proposées, contestées ou dupliquées ne sont pas incluses dans les compteurs qualifiés. Le résumé conserve un statut `incomplete` ou `undetermined` plutôt que de compléter les données manquantes.

Le validateur vérifie les références, les dates, les quantités, la cohérence année/période, les doublons de signature et les chevauchements datés. Il ne modifie pas les données reçues et ne fusionne aucune période. Les doublons et chevauchements sont signalés pour arbitrage.

Le module est volontairement non branché sur `index.html` et `preview/index.html` à cette phase : il ne modifie aucune date de départ.
