'use strict';
const assert = require('node:assert/strict');
const {
  createCareerModel, validateCareerModel, summarizeCareerModel, migrateLegacySummary
} = require('../src/career-model');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('OK  ' + name); }
  catch (error) { console.error('FAIL ' + name + '\n' + error.stack); process.exitCode = 1; }
}
const base = () => {
  const m = createCareerModel();
  m.sourceDocuments.push({
    id: 'src-1', filename: 'releve.pdf', documentType: 'releve',
    extractionMethod: 'pdf-text', pageCount: 2,
    importedAt: '2026-12-23T12:00:00Z', fingerprint: 'hash-1',
    privacyScope: 'session-only'
  });
  m.observations.push({
    id: 'obs-1', sourceDocumentId: 'src-1', pageNumber: 1,
    sourceLabel: 'Total tous régimes', rawValue: '112 trimestres',
    normalizedValue: { quarters: 112 }, extractionStatus: 'extracted', confidence: 0.99
  });
  m.careerPeriods.push({
    id: 'period-1', startDate: null, endDate: null, calendarYear: 2025,
    regime: 'unknown', sourceObservationIds: ['obs-1'],
    sourceDescription: 'Ligne annuelle 2025', overlapStatus: 'clear',
    validationStatus: 'unreviewed'
  });
  return m;
};
const allocation = (overrides = {}) => ({
  id: 'alloc-1', careerPeriodId: 'period-1', calendarYear: 2025,
  regime: 'CNIEG', category: 'unknown', subCategory: null,
  quantity: 4, eligibilityTags: [], qualificationStatus: 'unclassified',
  decisionId: null, insuranceTreatment: 'unknown', ...overrides
});

test('création du modèle conforme au schéma', () => {
  const m = createCareerModel();
  assert.equal(m.schema, 'career-ieg/1.0');
  assert.equal(validateCareerModel(m).valid, true);
});
test('ligne annuelle agrégée conservée en unknown', () => {
  const m = base(); m.quarterAllocations.push(allocation());
  assert.equal(validateCareerModel(m).valid, true);
  const s = summarizeCareerModel(m);
  assert.equal(s.totals.unknownDuration, 0); // non qualifiée : pas de cumul métier
  assert.deepEqual(s.excludedAllocationIds, ['alloc-1']);
});
test('une ventilation explicitement cotisée reste distincte', () => {
  const m = base(); m.quarterAllocations.push(allocation({
    category: 'cotised', qualificationStatus: 'user-confirmed', insuranceTreatment: 'included'
  }));
  const s = summarizeCareerModel(m);
  assert.equal(s.totals.cotisedDuration, 4);
  assert.equal(s.totals.totalInsuranceDuration, 4);
  assert.equal(s.totals.insuranceStatus, 'explicitly-classified');
});
test('assimilé et réputé cotisé ont des compteurs séparés', () => {
  const m = base();
  m.quarterAllocations.push(allocation({ id: 'a1', category: 'assimilated', qualificationStatus: 'officially-confirmed' }));
  m.quarterAllocations.push(allocation({ id: 'a2', category: 'reputed-cotised', qualificationStatus: 'officially-confirmed' }));
  const s = summarizeCareerModel(m);
  assert.equal(s.totals.assimilatedDuration, 4);
  assert.equal(s.totals.reputedCotisedDuration, 4);
  assert.equal(s.totals.cotisedDuration, 0);
});
test('catégorie unknown ne peut pas augmenter un compteur qualifié', () => {
  const m = base();
  m.quarterAllocations.push(allocation({ id: 'a1', qualificationStatus: 'officially-confirmed' }));
  assert.equal(summarizeCareerModel(m).totals.cotisedDuration, 0);
});
test('même allocation répétée : avertissement et exclusion des doublons', () => {
  const m = base();
  m.quarterAllocations.push(allocation({ id: 'a1', category: 'cotised', qualificationStatus: 'user-confirmed' }));
  m.quarterAllocations.push(allocation({ id: 'a2', category: 'cotised', qualificationStatus: 'user-confirmed' }));
  const s = summarizeCareerModel(m);
  assert.ok(s.warnings.some(w => /double comptage/.test(w.message)));
  assert.equal(s.totals.cotisedDuration, 0);
  assert.deepEqual(s.excludedAllocationIds.sort(), ['a1', 'a2']);
});
test('deux sources de même empreinte sont signalées, pas supprimées', () => {
  const m = base();
  m.sourceDocuments.push({ ...m.sourceDocuments[0], id: 'src-2', filename: 'copie.pdf' });
  const v = validateCareerModel(m);
  assert.equal(v.valid, true);
  assert.ok(v.warnings.some(w => /empreinte/.test(w.message)));
  assert.equal(m.sourceDocuments.length, 2);
});
test('référence de source absente rejetée', () => {
  const m = base(); m.observations[0].sourceDocumentId = 'absent';
  assert.equal(validateCareerModel(m).valid, false);
});
test('quantité négative rejetée', () => {
  const m = base(); m.quarterAllocations.push(allocation({ quantity: -1 }));
  assert.ok(validateCareerModel(m).errors.some(e => /quantité/.test(e.message)));
});
test('année de ventilation incohérente avec la période rejetée', () => {
  const m = base(); m.quarterAllocations.push(allocation({ calendarYear: 2024 }));
  assert.ok(validateCareerModel(m).errors.some(e => /année diffère/.test(e.message)));
});
test('chevauchement daté signalé sans fusion', () => {
  const m = base();
  m.careerPeriods[0].startDate = '2025-01-01'; m.careerPeriods[0].endDate = '2025-08-31';
  m.careerPeriods.push({ id: 'period-2', startDate: '2025-06-01', endDate: '2025-12-31', calendarYear: 2025, regime: 'unknown', sourceObservationIds: ['obs-1'], sourceDescription: 'Autre ligne', overlapStatus: 'possible-overlap', validationStatus: 'unreviewed' });
  const v = validateCareerModel(m);
  assert.equal(v.valid, true);
  assert.ok(v.warnings.some(w => /Chevauchement daté/.test(w.message)));
  assert.equal(m.careerPeriods.length, 2);
});
test('dates inversées rejetées', () => {
  const m = base(); m.careerPeriods[0].startDate = '2025-12-31'; m.careerPeriods[0].endDate = '2025-01-01';
  assert.ok(validateCareerModel(m).errors.some(e => /termine avant/.test(e.message)));
});
test('pas de dates fabriquées pour une année seule', () => {
  const m = base();
  assert.equal(m.careerPeriods[0].startDate, null);
  assert.equal(m.careerPeriods[0].endDate, null);
  assert.equal(validateCareerModel(m).valid, true);
});
test('décision explicite et justificatif source validés', () => {
  const m = base();
  m.quarterAllocations.push(allocation({ category: 'cotised', qualificationStatus: 'user-confirmed', decisionId: 'decision-1' }));
  m.qualificationDecisions.push({
    id: 'decision-1', targetId: 'alloc-1', decisionType: 'user-classification',
    categoryBefore: 'unknown', categoryAfter: 'cotised', rationale: 'Qualification vérifiée',
    evidenceObservationIds: ['obs-1'], decidedAt: '2026-12-23T12:30:00Z',
    decidedBy: 'user', effectiveDate: null
  });
  assert.equal(validateCareerModel(m).valid, true);
});
test('total assurance reste indéterminé sans qualification explicite dédiée', () => {
  const m = base();
  m.quarterAllocations.push(allocation({
    category: 'cotised', qualificationStatus: 'user-confirmed', insuranceTreatment: 'unknown'
  }));
  const s = summarizeCareerModel(m);
  assert.equal(s.totals.totalInsuranceDuration, null);
  assert.equal(s.totals.insuranceStatus, 'incomplete');
});
test('migration historique garde le total sans lui attribuer une nature', () => {
  const migrated = migrateLegacySummary({ T0: 112, bon: 2.5 });
  assert.equal(migrated.imported, true);
  assert.equal(migrated.observations.length, 2);
  assert.equal(migrated.sourceDocument.id, 'legacy-source');
  assert.match(migrated.note, /sans qualification/);
  assert.equal(migrated.observations[0].normalizedValue.legacyField, 'T0');
});
console.log('Résultat modèle carrière : ' + passed + ' tests réussis.');
