'use strict';

/**
 * V3.7.0 Phase A — modèle de carrière neutre et validateur.
 * Aucun barème ni aucune qualification juridique ne sont appliqués ici.
 * CommonJS pour être testable sous Node et réutilisable dans le navigateur.
 */

const ENUMS = Object.freeze({
  documentType: ['releve', 'C01', 'CRI', 'CET', 'MDPH', 'autre', 'inconnu'],
  extractionMethod: ['pdf-text', 'ocr', 'manual'],
  privacyScope: ['session-only'],
  extractionStatus: ['extracted', 'low-confidence', 'failed', 'manual'],
  overlapStatus: ['clear', 'possible-overlap', 'conflict', 'unresolved'],
  validationStatus: ['unreviewed', 'user-confirmed', 'officially-confirmed', 'disputed'],
  category: ['cotised', 'assimilated', 'reputed-cotised', 'non-cotised', 'unknown'],
  qualificationStatus: ['unclassified', 'proposed', 'user-confirmed', 'officially-confirmed', 'disputed'],
  decisionType: ['user-classification', 'official-decision', 'correction', 'rejection'],
  decidedBy: ['user', 'official-document'],
  insuranceTreatment: ['included', 'excluded', 'unknown']
});

const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const nonEmpty = v => typeof v === 'string' && v.trim().length > 0;
const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;
const isDateTime = v => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const hasEnum = (v, values) => values.includes(v);
const add = (list, path, message) => list.push({ path, message });
const unique = values => new Set(values).size === values.length;

function createCareerModel() {
  return {
    schema: 'career-ieg/1.0',
    sourceDocuments: [],
    observations: [],
    careerPeriods: [],
    quarterAllocations: [],
    qualificationDecisions: [],
    legacy: { imported: false, fields: {} },
    metadata: { createdAt: null, updatedAt: null, privacyScope: 'session-only' }
  };
}

function validateCareerModel(model) {
  const errors = [], warnings = [];
  if (!isObject(model)) return { valid: false, errors: [{ path: '$', message: 'Le modèle doit être un objet.' }], warnings };
  if (model.schema !== 'career-ieg/1.0') add(errors, 'schema', 'Version de schéma absente ou non prise en charge.');
  for (const key of ['sourceDocuments', 'observations', 'careerPeriods', 'quarterAllocations', 'qualificationDecisions']) {
    if (!Array.isArray(model[key])) add(errors, key, 'Une liste est attendue.');
  }
  if (!isObject(model.metadata)) add(errors, 'metadata', 'Métadonnées absentes.');
  else if (model.metadata.privacyScope !== 'session-only') add(errors, 'metadata.privacyScope', 'La portée de confidentialité doit rester session-only.');

  const lists = ['sourceDocuments', 'observations', 'careerPeriods', 'quarterAllocations', 'qualificationDecisions'];
  if (lists.some(key => !Array.isArray(model[key]))) return { valid: false, errors, warnings };

  const checkIds = key => {
    const ids = model[key].map(x => x && x.id);
    if (ids.some(id => !nonEmpty(id))) add(errors, key, 'Chaque élément doit avoir un identifiant non vide.');
    if (!unique(ids.filter(nonEmpty))) add(errors, key, 'Identifiants dupliqués.');
  };
  lists.forEach(checkIds);

  const sourceIds = new Set(model.sourceDocuments.filter(isObject).map(x => x.id));
  const observationIds = new Set(model.observations.filter(isObject).map(x => x.id));
  const periodIds = new Set(model.careerPeriods.filter(isObject).map(x => x.id));
  const decisionIds = new Set(model.qualificationDecisions.filter(isObject).map(x => x.id));

  model.sourceDocuments.forEach((s, i) => {
    const p = 'sourceDocuments[' + i + ']';
    if (!isObject(s)) return add(errors, p, 'Document source invalide.');
    if (!nonEmpty(s.filename)) add(errors, p + '.filename', 'Nom de fichier obligatoire.');
    if (!hasEnum(s.documentType, ENUMS.documentType)) add(errors, p + '.documentType', 'Type de document inconnu.');
    if (!hasEnum(s.extractionMethod, ENUMS.extractionMethod)) add(errors, p + '.extractionMethod', 'Méthode d’extraction invalide.');
    if (s.pageCount != null && (!Number.isInteger(s.pageCount) || s.pageCount < 1)) add(errors, p + '.pageCount', 'Le nombre de pages doit être un entier positif.');
    if (!isDateTime(s.importedAt)) add(errors, p + '.importedAt', 'Date d’import ISO invalide.');
    if (s.fingerprint != null && !nonEmpty(s.fingerprint)) add(errors, p + '.fingerprint', 'Empreinte vide invalide.');
    if (s.privacyScope !== 'session-only') add(errors, p + '.privacyScope', 'La portée doit être session-only.');
  });

  model.observations.forEach((o, i) => {
    const p = 'observations[' + i + ']';
    if (!isObject(o)) return add(errors, p, 'Observation invalide.');
    if (!sourceIds.has(o.sourceDocumentId)) add(errors, p + '.sourceDocumentId', 'Document source introuvable.');
    if (o.pageNumber != null && (!Number.isInteger(o.pageNumber) || o.pageNumber < 1)) add(errors, p + '.pageNumber', 'Numéro de page invalide.');
    if (!nonEmpty(o.sourceLabel)) add(errors, p + '.sourceLabel', 'Libellé source obligatoire.');
    if (typeof o.rawValue !== 'string') add(errors, p + '.rawValue', 'La valeur brute doit être conservée sous forme de texte.');
    if (o.normalizedValue != null && !isObject(o.normalizedValue)) add(errors, p + '.normalizedValue', 'La valeur normalisée doit être un objet.');
    if (!hasEnum(o.extractionStatus, ENUMS.extractionStatus)) add(errors, p + '.extractionStatus', 'Statut d’extraction invalide.');
    if (o.confidence != null && (typeof o.confidence !== 'number' || o.confidence < 0 || o.confidence > 1)) add(errors, p + '.confidence', 'La confiance technique doit être comprise entre 0 et 1.');
  });

  model.careerPeriods.forEach((c, i) => {
    const p = 'careerPeriods[' + i + ']';
    if (!isObject(c)) return add(errors, p, 'Période invalide.');
    if (c.startDate != null && !isDate(c.startDate)) add(errors, p + '.startDate', 'Date de début invalide.');
    if (c.endDate != null && !isDate(c.endDate)) add(errors, p + '.endDate', 'Date de fin invalide.');
    if (c.startDate && c.endDate && isDate(c.startDate) && isDate(c.endDate) && c.startDate > c.endDate) add(errors, p, 'La période se termine avant son début.');
    if (c.calendarYear != null && (!Number.isInteger(c.calendarYear) || c.calendarYear < 1900 || c.calendarYear > 2200)) add(errors, p + '.calendarYear', 'Année invalide.');
    if (!nonEmpty(c.regime)) add(errors, p + '.regime', 'Régime explicite ou « unknown » obligatoire.');
    if (!Array.isArray(c.sourceObservationIds) || c.sourceObservationIds.length === 0) add(errors, p + '.sourceObservationIds', 'Au moins une observation source est requise.');
    else c.sourceObservationIds.forEach((id, j) => { if (!observationIds.has(id)) add(errors, p + '.sourceObservationIds[' + j + ']', 'Observation source introuvable.'); });
    if (typeof c.sourceDescription !== 'string') add(errors, p + '.sourceDescription', 'Libellé source obligatoire (chaîne, éventuellement vide).');
    if (!hasEnum(c.overlapStatus, ENUMS.overlapStatus)) add(errors, p + '.overlapStatus', 'Statut de chevauchement invalide.');
    if (!hasEnum(c.validationStatus, ENUMS.validationStatus)) add(errors, p + '.validationStatus', 'Statut de validation invalide.');
    if (c.startDate == null && c.endDate == null && c.calendarYear == null) warnings.push({ path: p, message: 'Période sans date ni année : conserver comme donnée non datée, sans fabriquer de dates.' });
  });

  model.quarterAllocations.forEach((a, i) => {
    const p = 'quarterAllocations[' + i + ']';
    if (!isObject(a)) return add(errors, p, 'Ventilation invalide.');
    if (!periodIds.has(a.careerPeriodId)) add(errors, p + '.careerPeriodId', 'Période de carrière introuvable.');
    if (!Number.isInteger(a.calendarYear) || a.calendarYear < 1900 || a.calendarYear > 2200) add(errors, p + '.calendarYear', 'Année invalide.');
    if (!nonEmpty(a.regime)) add(errors, p + '.regime', 'Régime explicite ou « unknown » obligatoire.');
    if (!hasEnum(a.category, ENUMS.category)) add(errors, p + '.category', 'Catégorie invalide.');
    if (typeof a.quantity !== 'number' || !Number.isFinite(a.quantity) || a.quantity < 0 || a.quantity > 4) add(errors, p + '.quantity', 'La quantité doit être un nombre fini entre 0 et 4.');
    if (a.subCategory != null && typeof a.subCategory !== 'string') add(errors, p + '.subCategory', 'Sous-catégorie invalide.');
    if (!Array.isArray(a.eligibilityTags) || a.eligibilityTags.some(x => !nonEmpty(x))) add(errors, p + '.eligibilityTags', 'Liste de tags invalide.');
    if (!hasEnum(a.qualificationStatus, ENUMS.qualificationStatus)) add(errors, p + '.qualificationStatus', 'Statut de qualification invalide.');
    if (a.decisionId != null && !decisionIds.has(a.decisionId)) add(errors, p + '.decisionId', 'Décision de qualification introuvable.');
    if (a.category === 'unknown' && a.qualificationStatus === 'officially-confirmed') warnings.push({ path: p, message: 'Une catégorie unknown ne devrait pas être déclarée officiellement qualifiée.' });
    if (a.insuranceTreatment != null && !hasEnum(a.insuranceTreatment, ENUMS.insuranceTreatment)) add(errors, p + '.insuranceTreatment', 'Traitement assurance invalide.');
  });

  model.qualificationDecisions.forEach((d, i) => {
    const p = 'qualificationDecisions[' + i + ']';
    if (!isObject(d)) return add(errors, p, 'Décision invalide.');
    if (!nonEmpty(d.targetId) || (!periodIds.has(d.targetId) && !model.quarterAllocations.some(a => a && a.id === d.targetId))) add(errors, p + '.targetId', 'Cible de décision introuvable.');
    if (!hasEnum(d.decisionType, ENUMS.decisionType)) add(errors, p + '.decisionType', 'Type de décision invalide.');
    if (typeof d.categoryBefore !== 'string' || typeof d.categoryAfter !== 'string') add(errors, p, 'Catégories avant/après obligatoires.');
    if (!nonEmpty(d.rationale)) add(errors, p + '.rationale', 'Motif explicite obligatoire.');
    if (!Array.isArray(d.evidenceObservationIds)) add(errors, p + '.evidenceObservationIds', 'Liste de justificatifs invalide.');
    else d.evidenceObservationIds.forEach((id, j) => { if (!observationIds.has(id)) add(errors, p + '.evidenceObservationIds[' + j + ']', 'Observation justificative introuvable.'); });
    if (!isDateTime(d.decidedAt)) add(errors, p + '.decidedAt', 'Date de décision ISO invalide.');
    if (!hasEnum(d.decidedBy, ENUMS.decidedBy)) add(errors, p + '.decidedBy', 'Auteur de décision invalide.');
    if (d.effectiveDate != null && !isDate(d.effectiveDate)) add(errors, p + '.effectiveDate', 'Date d’effet invalide.');
  });

  // Contrôles de cohérence entre l’année/le régime de la période et ses ventilations.
  model.quarterAllocations.forEach((a, i) => {
    const period = model.careerPeriods.find(p => p && p.id === a.careerPeriodId);
    if (period && period.calendarYear != null && period.calendarYear !== a.calendarYear) add(errors, 'quarterAllocations[' + i + '].calendarYear', 'L’année diffère de celle de la période source.');
    if (period && period.regime !== 'unknown' && a.regime !== 'unknown' && period.regime !== a.regime) warnings.push({ path: 'quarterAllocations[' + i + '].regime', message: 'Le régime de la ventilation diffère de celui de la période : vérifier la ventilation multi-régimes.' });
  });

  // Les chevauchements datés sont signalés sans fusion ni arbitrage automatique.
  for (let i = 0; i < model.careerPeriods.length; i++) {
    const a = model.careerPeriods[i];
    if (!isObject(a) || !isDate(a.startDate) || !isDate(a.endDate)) continue;
    for (let j = i + 1; j < model.careerPeriods.length; j++) {
      const b = model.careerPeriods[j];
      if (!isObject(b) || !isDate(b.startDate) || !isDate(b.endDate)) continue;
      if (a.regime === b.regime && a.startDate <= b.endDate && b.startDate <= a.endDate) {
        warnings.push({ path: 'careerPeriods', message: 'Chevauchement daté entre « ' + a.id + ' » et « ' + b.id + ' » : ne pas cumuler sans arbitrage.' });
      }
    }
  }

  // Les références de décision peuvent viser les allocations : vérification après parcours complet.
  model.quarterAllocations.forEach((a, i) => {
    if (a && a.decisionId && !decisionIds.has(a.decisionId)) add(errors, 'quarterAllocations[' + i + '].decisionId', 'Décision de qualification introuvable.');
  });

  const fingerprintGroups = groupBy(model.sourceDocuments.filter(s => s && nonEmpty(s.fingerprint)), s => s.fingerprint);
  fingerprintGroups.forEach(group => { if (group.length > 1) warnings.push({ path: 'sourceDocuments', message: 'Même empreinte de document présente plusieurs fois : vérifier le doublon sans supprimer les traces.' }); });
  const allocationGroups = groupBy(model.quarterAllocations.filter(isObject), allocationSignature);
  allocationGroups.forEach(group => { if (group.length > 1) warnings.push({ path: 'quarterAllocations', message: 'Ventilations identiques détectées : risque de double comptage ; arbitrage requis.' }); });

  return { valid: errors.length === 0, errors, warnings };
}

function groupBy(items, keyFn) {
  const groups = new Map();
  items.forEach(item => { const key = keyFn(item); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(item); });
  return [...groups.values()];
}
function allocationSignature(a) {
  return [a.careerPeriodId, a.calendarYear, a.regime, a.category, a.subCategory || '', a.quantity].join('|');
}

/**
 * Résumé descriptif uniquement. Aucune règle d'éligibilité ni plafond réglementaire.
 * Les allocations non qualifiées, contestées ou dupliquées sont exclues des sommes.
 */
function summarizeCareerModel(model) {
  const validation = validateCareerModel(model);
  const result = {
    valid: validation.valid,
    errors: validation.errors,
    warnings: validation.warnings,
    totals: {
      cotisedDuration: 0, assimilatedDuration: 0, reputedCotisedDuration: 0,
      nonCotisedDuration: 0, unknownDuration: 0, totalDeclaredDuration: 0,
      totalInsuranceDuration: null, insuranceStatus: 'undetermined'
    },
    excludedAllocationIds: []
  };
  if (!validation.valid) return result;
  const duplicateGroups = groupBy(model.quarterAllocations, allocationSignature).filter(g => g.length > 1);
  const duplicates = new Set(duplicateGroups.flat().map(a => a.id));
  const buckets = {
    cotised: 'cotisedDuration', assimilated: 'assimilatedDuration',
    'reputed-cotised': 'reputedCotisedDuration', 'non-cotised': 'nonCotisedDuration', unknown: 'unknownDuration'
  };
  model.quarterAllocations.forEach(a => {
    result.totals.totalDeclaredDuration += a.quantity;
    if (duplicates.has(a.id) || ['unclassified', 'proposed', 'disputed'].includes(a.qualificationStatus)) {
      result.excludedAllocationIds.push(a.id); return;
    }
    result.totals[buckets[a.category]] += a.quantity;
  });
  const confirmed = model.quarterAllocations.filter(a =>
    !duplicates.has(a.id) && ['user-confirmed', 'officially-confirmed'].includes(a.qualificationStatus)
  );
  const insuranceComplete = confirmed.length > 0 && confirmed.every(a =>
    a.insuranceTreatment === 'included' || a.insuranceTreatment === 'excluded'
  );
  if (insuranceComplete) {
    result.totals.totalInsuranceDuration = confirmed
      .filter(a => a.insuranceTreatment === 'included')
      .reduce((sum, a) => sum + a.quantity, 0);
    result.totals.insuranceStatus = 'explicitly-classified';
  } else if (confirmed.length || model.quarterAllocations.length) {
    result.totals.insuranceStatus = 'incomplete';
  }
  return result;
}

/** Représente un total historique sans lui inventer une nature juridique. */
function migrateLegacySummary(fields) {
  const safe = isObject(fields) ? { ...fields } : {};
  const observations = [];
  Object.entries(safe).forEach(([key, value]) => {
    observations.push({
      id: 'legacy-' + key,
      sourceDocumentId: 'legacy-source',
      pageNumber: null,
      sourceLabel: key,
      rawValue: String(value),
      normalizedValue: { legacyField: key, value },
      extractionStatus: 'manual',
      confidence: null
    });
  });
  return {
    imported: true,
    sourceDocument: { id: 'legacy-source', filename: 'Données historiques', documentType: 'inconnu', extractionMethod: 'manual', importedAt: null, privacyScope: 'session-only' },
    fields: safe,
    note: 'Valeurs héritées conservées sans qualification juridique automatique.',
    observations
  };
}

module.exports = { ENUMS, createCareerModel, validateCareerModel, summarizeCareerModel, migrateLegacySummary, allocationSignature };
