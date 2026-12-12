/** Release gates for preview and reviewed publication channels. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENGINE_VERSION } from '@anesthesia/engine';
import { SCENARIOS } from '@anesthesia/scenarios';
import {
  buildAnesthesiaCompletionCatalog, buildModuleCompletionCatalog,
} from '@anesthesia/catalog/scenario-completion';
import { EMERGENCY_MEDICINE_SCENARIOS } from '../src/modules/emergency-medicine/scenarios';
import { CRITICAL_CARE_SCENARIOS } from '../src/modules/critical-care/scenarios';
import { CARDIOLOGY_SCENARIOS } from '../src/modules/cardiology/scenarios';
import { RESPIRATORY_MEDICINE_SCENARIOS } from '../src/modules/respiratory-medicine/scenarios';
import { PEDIATRICS_SCENARIOS } from '../src/modules/pediatrics/scenarios';
import { NEUROLOGY_SCENARIOS } from '../src/modules/neurology/scenarios';
import { TOXICOLOGY_SCENARIOS } from '../src/modules/toxicology/scenarios';
import { OBSTETRICS_SCENARIOS } from '../src/modules/obstetrics/scenarios';
import { NEONATOLOGY_SCENARIOS } from '../src/modules/neonatology/scenarios';
import { ENDOCRINE_METABOLIC_SCENARIOS } from '../src/modules/endocrine-metabolic/scenarios';
import { RENAL_ELECTROLYTE_SCENARIOS } from '../src/modules/renal-electrolyte/scenarios';
import { INFECTIOUS_DISEASE_SCENARIOS } from '../src/modules/infectious-disease/scenarios';
import { MEDICAL_SURGICAL_NURSING_SCENARIOS } from '../src/modules/medical-surgical-nursing/scenarios';
import { ONCOLOGY_SCENARIOS } from '../src/modules/oncology/scenarios';
import { SURGERY_TRAUMA_SCENARIOS } from '../src/modules/surgery-trauma/scenarios';
import { buildScenarioQualityCatalogs } from '@platform/catalog/scenario-quality';
import { absentGuideSections } from '@platform/facilitation/guide';
import { EXPLAINER_FLOOR, knowledgeGaps } from '@platform/knowledge/knowledge-sets';
import { catalogFloorBlockers, scenarioKey } from '@platform/catalog/catalog-growth';
import { CORRECTIONS } from '@platform/docs/corrections';
import { FACILITATED_SCENARIOS } from '@platform/facilitation/scenario-catalog';
import { QUALITY_DEPENDENCY_RECEIPTS, QUALITY_RECORDS } from './quality-records';
import { assertQualityDependencies } from './quality-dependencies';
import { maturityFor, type MaturitySubjectKind } from '@platform/catalog/maturity';
import type { ScenarioRapidCycle } from '@anesthesia/scenarios/types';
import { moduleMaturity, RAPID_CYCLE_SCENARIOS } from './module-maturity';
import {
  isReviewedOnlyStatus, previewEvidenceFor, previewPublication, scenarioPreviewEvidence,
  type NonScenarioEvidenceInput,
} from '@platform/governance/publication';
import { EDITORIAL_BOARD, reviewableItems } from '@platform/governance/records';
import { gate, reportCoverage, uncoveredDomains } from '@platform/governance/review-gate';
import {
  exportDisclosureBlockers, honestySurfaceBlockers, reviewStatusReport,
} from '@platform/governance/review-status';
import { EventLog } from '@platform/log/event-log';
import {
  NOT_CLINICALLY_REVIEWED, NOT_FOR_CLINICAL_USE, TranscriptRecorder,
} from '@platform/transcript/transcript';
import { notesToMarkdown } from '@platform/governance/review-notes';
import { practiceHistoryExport } from '@anesthesia/catalog/practice-history';
import { ROUTES } from '@routes/routes';
import { buildValidationReport } from '@platform/docs/validation-report';
import { allExplainers } from '@platform/knowledge/explainer-registry';
import { DRUG_CARDS } from '@anesthesia/content/drug-cards';
import { REGIONS } from '@anesthesia/region/profiles';

/**
 * Pull the fields the per-kind evidence rules read out of the content itself.
 *
 * `ReviewableItem` carries review metadata rather than content, so the evidence
 * has to come from the source collections. An item whose id resolves to nothing
 * yields an empty input, and every rule then fails it — the same fail-closed
 * behaviour as an unknown kind.
 */
/** Every authored rapid-cycle point, by the composite id governance judges it under. */
const RAPID_CYCLE_POINTS = new Map(RAPID_CYCLE_SCENARIOS.flatMap((scenario) =>
  (scenario.rapidCycle ?? []).map((point): readonly [string, ScenarioRapidCycle] =>
    [`${scenario.metadata.id}-${point.id}`, point])));

function nonScenarioEvidenceInput(item: { kind: string; id: string }): NonScenarioEvidenceInput {
  if (item.kind === 'tutor-rule') {
    const point = RAPID_CYCLE_POINTS.get(item.id);
    return point
      ? { directive: point.directive, sourceLocator: point.sourceLocator,
        boundedRehearsal: point.windowTicks > 0 && point.cycleCap >= 3 && point.cycleCap <= 6 }
      : {};
  }
  if (item.kind === 'explainer') {
    // Every module's, not anesthesia's: looking in one module's array reported a
    // second module's explainers as missing the source and limitation they state.
    const explainer = allExplainers().find((entry) => entry.explainer.id === item.id)?.explainer;
    return explainer
      ? { reflects: explainer.reflects, simplifies: explainer.simplifies, body: explainer.body }
      : {};
  }
  if (item.kind === 'drug-card') {
    const card = DRUG_CARDS.find((entry) => entry.drugId === item.id);
    return card
      ? { sourceId: card.dosing.sourceId, sourceTitle: card.dosing.sourceTitle,
        comparedWithLabel: card.dosing.comparedWithLabel }
      : {};
  }
  const region = REGIONS.find((entry) => entry.id === item.id);
  return region
    ? { guideline: `${region.airwayGuideline.issuingBody} ${region.airwayGuideline.name}`,
      practiceNote: region.targetControlledInfusion.note,
      namesUnavailable: region.doesNotCover.trim().length > 0 }
    : {};
}

export type ReleaseChannel = 'preview' | 'reviewed';

const root = fileURLToPath(new URL('..', import.meta.url));
/** Passed in rather than read from a clock, so the gate is reproducible. */
const today = new Date(process.env.SOURCE_DATE ?? '2026-08-19T00:00:00Z');

export function releaseChannelFrom(args: readonly string[]): ReleaseChannel {
  const option = args.find((arg) => arg.startsWith('--channel='));
  if (!option) return 'preview';
  const value = option.slice('--channel='.length);
  if (value === 'preview' || value === 'reviewed') return value;
  throw new Error(`Unknown release channel "${value}". Expected preview or reviewed.`);
}

function subjectKind(kind: ReturnType<typeof reviewableItems>[number]['kind']): MaturitySubjectKind {
  if (kind === 'explainer') return 'explanation';
  if (kind === 'debrief-template') return 'debrief-rule';
  if (kind === 'region-profile') return 'practice-region';
  return kind;
}

export function main(): void {
  const release = process.argv.includes('--release');
  const channel = releaseChannelFrom(process.argv.slice(2));
  const completion = buildAnesthesiaCompletionCatalog(SCENARIOS, ENGINE_VERSION);
  const emergencyCompletion = buildModuleCompletionCatalog(
    EMERGENCY_MEDICINE_SCENARIOS, ENGINE_VERSION, 'emergency-medicine',
    'emergency-department', 'state_transition',
  );
  const criticalCareCompletion = buildModuleCompletionCatalog(
    CRITICAL_CARE_SCENARIOS, ENGINE_VERSION, 'critical-care',
    'icu', 'state_transition',
  );
  const cardiologyCompletion = buildModuleCompletionCatalog(
    CARDIOLOGY_SCENARIOS, ENGINE_VERSION, 'cardiology', 'clinic', 'state_transition',
  );
  const respiratoryMedicineCompletion = buildModuleCompletionCatalog(
    RESPIRATORY_MEDICINE_SCENARIOS, ENGINE_VERSION, 'respiratory-medicine',
    'icu', 'state_transition',
  );
  const pediatricsCompletion = buildModuleCompletionCatalog(
    PEDIATRICS_SCENARIOS, ENGINE_VERSION, 'pediatrics',
    'emergency-department', 'state_transition',
  );
  const neurologyCompletion = buildModuleCompletionCatalog(
    NEUROLOGY_SCENARIOS, ENGINE_VERSION, 'neurology', 'ward', 'state_transition',
  );
  const toxicologyCompletion = buildModuleCompletionCatalog(
    TOXICOLOGY_SCENARIOS, ENGINE_VERSION, 'toxicology', 'emergency-department', 'state_transition',
  );
  const obstetricsCompletion = buildModuleCompletionCatalog(
    OBSTETRICS_SCENARIOS, ENGINE_VERSION, 'obstetrics', 'delivery-room', 'state_transition',
  );
  const neonatologyCompletion = buildModuleCompletionCatalog(
    NEONATOLOGY_SCENARIOS, ENGINE_VERSION, 'neonatology', 'delivery-room', 'state_transition',
  );
  const endocrineMetabolicCompletion = buildModuleCompletionCatalog(
    ENDOCRINE_METABOLIC_SCENARIOS, ENGINE_VERSION, 'endocrine-metabolic', 'ward', 'state_transition',
  );
  const renalElectrolyteCompletion = buildModuleCompletionCatalog(
    RENAL_ELECTROLYTE_SCENARIOS, ENGINE_VERSION, 'renal-electrolyte', 'ward', 'state_transition',
  );
  const infectiousDiseaseCompletion = buildModuleCompletionCatalog(
    INFECTIOUS_DISEASE_SCENARIOS, ENGINE_VERSION, 'infectious-disease', 'emergency-department', 'state_transition',
  );
  const medicalSurgicalNursingCompletion = buildModuleCompletionCatalog(
    MEDICAL_SURGICAL_NURSING_SCENARIOS, ENGINE_VERSION, 'medical-surgical-nursing', 'ward', 'state_transition',
  );
  const oncologyCompletion = buildModuleCompletionCatalog(
    ONCOLOGY_SCENARIOS, ENGINE_VERSION, 'oncology', 'clinic', 'state_transition',
  );
  const surgeryTraumaCompletion = buildModuleCompletionCatalog(
    SURGERY_TRAUMA_SCENARIOS, ENGINE_VERSION, 'surgery-trauma', 'ward', 'state_transition',
  );
  const qualityCatalogs = buildScenarioQualityCatalogs([
    completion,
    emergencyCompletion,
    criticalCareCompletion,
    cardiologyCompletion,
    respiratoryMedicineCompletion,
    pediatricsCompletion,
    neurologyCompletion,
    toxicologyCompletion,
    obstetricsCompletion,
    neonatologyCompletion,
    endocrineMetabolicCompletion,
    renalElectrolyteCompletion,
    infectiousDiseaseCompletion,
    medicalSurgicalNursingCompletion,
    oncologyCompletion,
    surgeryTraumaCompletion,
  ], QUALITY_RECORDS);
  assertQualityDependencies(QUALITY_RECORDS, QUALITY_DEPENDENCY_RECEIPTS, root);
  const quality = qualityCatalogs.get('anesthesia')!;
  const emergencyQuality = qualityCatalogs.get('emergency-medicine')!;
  const criticalCareQuality = qualityCatalogs.get('critical-care')!;
  const cardiologyQuality = qualityCatalogs.get('cardiology')!;
  const respiratoryMedicineQuality = qualityCatalogs.get('respiratory-medicine')!;
  const pediatricsQuality = qualityCatalogs.get('pediatrics')!;
  const neurologyQuality = qualityCatalogs.get('neurology')!;
  const toxicologyQuality = qualityCatalogs.get('toxicology')!;
  const obstetricsQuality = qualityCatalogs.get('obstetrics')!;
  const neonatologyQuality = qualityCatalogs.get('neonatology')!;
  const endocrineMetabolicQuality = qualityCatalogs.get('endocrine-metabolic')!;
  const renalElectrolyteQuality = qualityCatalogs.get('renal-electrolyte')!;
  const infectiousDiseaseQuality = qualityCatalogs.get('infectious-disease')!;
const medicalSurgicalNursingQuality = qualityCatalogs.get('medical-surgical-nursing')!;
  const oncologyQuality = qualityCatalogs.get('oncology')!;
  const surgeryTraumaQuality = qualityCatalogs.get('surgery-trauma')!;
  const maturity = moduleMaturity(completion, quality);
  const emergencyMaturity = moduleMaturity(emergencyCompletion, emergencyQuality);
  const criticalCareMaturity = moduleMaturity(criticalCareCompletion, criticalCareQuality);
  const cardiologyMaturity = moduleMaturity(cardiologyCompletion, cardiologyQuality);
  const respiratoryMedicineMaturity = moduleMaturity(
    respiratoryMedicineCompletion, respiratoryMedicineQuality,
  );
  const pediatricsMaturity = moduleMaturity(pediatricsCompletion, pediatricsQuality);
  const neurologyMaturity = moduleMaturity(neurologyCompletion, neurologyQuality);
  const toxicologyMaturity = moduleMaturity(toxicologyCompletion, toxicologyQuality);
  const obstetricsMaturity = moduleMaturity(obstetricsCompletion, obstetricsQuality);
  const neonatologyMaturity = moduleMaturity(neonatologyCompletion, neonatologyQuality);
  const endocrineMetabolicMaturity = moduleMaturity(endocrineMetabolicCompletion, endocrineMetabolicQuality);
  const renalElectrolyteMaturity = moduleMaturity(renalElectrolyteCompletion, renalElectrolyteQuality);
  const infectiousDiseaseMaturity = moduleMaturity(infectiousDiseaseCompletion, infectiousDiseaseQuality);
  const medicalSurgicalNursingMaturity = moduleMaturity(medicalSurgicalNursingCompletion, medicalSurgicalNursingQuality);
  const oncologyMaturity = moduleMaturity(oncologyCompletion, oncologyQuality);
  const surgeryTraumaMaturity = moduleMaturity(surgeryTraumaCompletion, surgeryTraumaQuality);
  const moduleCatalogs = [
    { completion, quality, maturity },
    { completion: emergencyCompletion, quality: emergencyQuality, maturity: emergencyMaturity },
    { completion: criticalCareCompletion, quality: criticalCareQuality, maturity: criticalCareMaturity },
    { completion: cardiologyCompletion, quality: cardiologyQuality, maturity: cardiologyMaturity },
    { completion: respiratoryMedicineCompletion, quality: respiratoryMedicineQuality,
      maturity: respiratoryMedicineMaturity },
    { completion: pediatricsCompletion, quality: pediatricsQuality, maturity: pediatricsMaturity },
    { completion: neurologyCompletion, quality: neurologyQuality, maturity: neurologyMaturity },
    { completion: toxicologyCompletion, quality: toxicologyQuality, maturity: toxicologyMaturity },
    { completion: obstetricsCompletion, quality: obstetricsQuality, maturity: obstetricsMaturity },
    { completion: neonatologyCompletion, quality: neonatologyQuality, maturity: neonatologyMaturity },
    { completion: endocrineMetabolicCompletion, quality: endocrineMetabolicQuality, maturity: endocrineMetabolicMaturity },
    { completion: renalElectrolyteCompletion, quality: renalElectrolyteQuality, maturity: renalElectrolyteMaturity },
    { completion: infectiousDiseaseCompletion, quality: infectiousDiseaseQuality, maturity: infectiousDiseaseMaturity },
    { completion: medicalSurgicalNursingCompletion, quality: medicalSurgicalNursingQuality, maturity: medicalSurgicalNursingMaturity },
    { completion: oncologyCompletion, quality: oncologyQuality, maturity: oncologyMaturity },
    { completion: surgeryTraumaCompletion, quality: surgeryTraumaQuality, maturity: surgeryTraumaMaturity },
  ];
  const validation = buildValidationReport();
  const evidenceOptions = {
    validationReportPresent: true,
    faceValidityProcedureDocumented: existsSync(join(root, 'docs', 'face-validity-rubric.md')),
  };
  const blocking: string[] = [];

  for (const moduleCatalog of moduleCatalogs) {
    for (const scenario of moduleCatalog.completion.scenarios) {
      const qualityRecord = moduleCatalog.quality.scenarios.find(
        (entry) => entry.scenarioId === scenario.scenarioId
          && entry.contentVersion === scenario.contentVersion,
      )!;
      const record = maturityFor(
        moduleCatalog.maturity, 'scenario', scenario.scenarioId, scenario.contentVersion,
      )!;
      const verdict = previewPublication(
        record,
        scenarioPreviewEvidence(scenario, qualityRecord, evidenceOptions),
      );
      if (verdict.status === 'blocked') {
        blocking.push(`scenario "${scenario.scenarioId}" ${verdict.reasons.join('; ')}`);
      }
    }
  }

  // The ratified count is a floor: growth needs nothing, a fall needs a recorded withdrawal.
  blocking.push(...catalogFloorBlockers(FACILITATED_SCENARIOS
    .filter((entry) => entry.scenario.metadata.maturity !== 'withdrawn')
    .map((entry) => scenarioKey(entry.moduleRoute, entry.scenario.metadata.id)), CORRECTIONS));

  const items = reviewableItems();
  const reviewCoverage = reportCoverage(items, today);
  for (const item of items) {
    const record = moduleCatalogs.map((catalog) => maturityFor(
      catalog.maturity, subjectKind(item.kind), item.id, item.contentVersion,
    )).find((candidate) => candidate !== undefined);
    if (!record) {
      blocking.push(`${item.kind} "${item.id}" has no exact-version maturity record`);
      continue;
    }
    if (item.kind !== 'scenario') {
      // A kind with no rule fails closed AND says so, rather than reporting six
      // missed gates for a contract nobody ever wrote.
      const contract = previewEvidenceFor(
        subjectKind(item.kind), nonScenarioEvidenceInput(item), evidenceOptions,
      );
      if (contract.contract === 'none') {
        blocking.push(`${item.kind} "${item.id}" ${contract.reason}`);
      } else {
        const verdict = previewPublication(record, contract.evidence);
        if (verdict.status === 'blocked') {
          blocking.push(`${item.kind} "${item.id}" ${verdict.reasons.join('; ')}`);
        }
      }
    }
    if (channel === 'reviewed' && !isReviewedOnlyStatus(record.status)) {
      blocking.push(`${item.kind} "${item.id}" is ${record.status}, not clinically reviewed`);
    }
    if (channel === 'reviewed') {
      const verdict = gate(item, today);
      if (verdict.status !== 'current') {
        blocking.push(
          `${item.kind} "${item.id}" review is ${verdict.status}: `
          + verdict.reason,
        );
      }
    }
  }

  if (channel === 'reviewed') {
    for (const domain of uncoveredDomains(items, EDITORIAL_BOARD)) {
      blocking.push(`domain "${domain}" has no qualified reviewer on the board`);
    }
    if (validation.faceValidity.reviewers < validation.faceValidity.required) {
      blocking.push(
        `face-validity review is incomplete: ${validation.faceValidity.reviewers} of `
        + `${validation.faceValidity.required} reviewers`,
      );
    }
  }
  // The honesty surfaces. Publishing an unsigned corpus is defensible only while
  // a reader can see, by name, what is published and under what label — so the
  // surface that says it is a release gate, not a nice-to-have. If it goes
  // missing, or stops covering every item, the release stops.
  blocking.push(...honestySurfaceBlockers(
    ROUTES,
    reviewStatusReport(),
    moduleCatalogs.reduce((sum, catalog) => sum + catalog.maturity.recordCount, 0),
  ));

  // The exports are honesty surfaces too: a file that leaves the interface still
  // has to say what it is and that nothing in it is signed. The concentration CSV
  // and the acknowledgement modal are React modules that pull CSS in, which this
  // script has no loader for, so those two are held by their tests instead.
  const logHeader = { scenarioId: 'routine-induction', engineVersion: ENGINE_VERSION, modelSetRevision: '1' };
  const eventLog = new EventLog();
  blocking.push(...exportDisclosureBlockers([
    {
      name: 'transcript',
      text: JSON.stringify(new TranscriptRecorder({
        moduleId: 'anesthesia',
        scenarioId: SCENARIOS[0]!.metadata.id,
        versions: { engine: ENGINE_VERSION, content: '1.0.0', modelSet: '1', scenario: '1.0.0' },
        practiceRegion: 'US',
        seed: 1,
        guidanceLevel: 'unassisted',
      }).build('gate')),
    },
    { name: 'event log (text)', text: eventLog.toText(logHeader) },
    { name: 'event log (JSON)', text: eventLog.toJson(logHeader) },
    {
      name: 'review notes',
      text: notesToMarkdown([], { reviewer: '', appVersion: 'gate', generatedOn: '2026-01-01' }),
    },
    { name: 'practice history', text: practiceHistoryExport([]) },
  ], [NOT_FOR_CLINICAL_USE, NOT_CLINICALLY_REVIEWED]));

  const failedBenchmarks = validation.benchmarks.filter((benchmark) => !benchmark.passes);
  if (failedBenchmarks.length > 0) {
    blocking.push(`${failedBenchmarks.length} physiological benchmark(s) outside tolerance`);
  }

  process.stdout.write(
    `publication gate: ${channel} channel; ${moduleCatalogs.reduce(
      (sum, catalog) => sum + catalog.maturity.recordCount, 0,
    )} clinical maturity records; `
    + `${reviewCoverage.current} of ${reviewCoverage.total} clinical items under current review\n`,
  );
  for (const reason of blocking) process.stdout.write(`  - ${reason}\n`);

  // Reported, never blocking: an absent guide section is printed as absent, so it
  // misleads nobody, and this line keeps the gap counted rather than forgotten.
  const absentCounts = new Map<string, number>();
  for (const entry of FACILITATED_SCENARIOS) {
    for (const id of absentGuideSections(entry)) absentCounts.set(id, (absentCounts.get(id) ?? 0) + 1);
  }
  process.stdout.write(`facilitator guides: ${FACILITATED_SCENARIOS.length}; absent sections: ${
    [...absentCounts].map(([id, count]) => `${id} ${count}`).join(', ') || 'none'}\n`);

  // The knowledge layer's floor and gaps. Reported, not blocking: an empty set is
  // stated on /review-status, and filling one is sourced clinical authoring.
  const gaps = knowledgeGaps();
  const short = gaps.filter((gap) => gap.explainersShort > 0);
  const uncarded = gaps.flatMap((gap) => gap.agentsWithoutCard.map((agent) => `${gap.moduleId}:${agent}`));
  const outside = gaps.flatMap((gap) => gap.showMeOutsideModule.map((id) => `${gap.moduleId}:${id}`));
  const outOfScope = gaps.flatMap((gap) => gap.outOfScope.map((id) => `${gap.moduleId}:${id}`));
  process.stdout.write(`knowledge: ${short.length} of ${gaps.length} modules below the ${EXPLAINER_FLOOR}-explainer floor; `
    + `formulary agents without a card: ${uncarded.length === 0 ? 'none' : uncarded.join(', ')}; `
    + `"show me" outside its module: ${outside.length === 0 ? 'none' : outside.join(', ')}; `
    + `text instructing a dose: ${outOfScope.length === 0 ? 'none' : outOfScope.join(', ')}\n`);

  if (!release) {
    if (blocking.length > 0) {
      process.stdout.write(
        `publication gate: ${blocking.length} ${channel}-channel blocker(s). `
        + 'This is a development build, so it continues.\n',
      );
    }
    return;
  }
  if (blocking.length > 0) {
    process.stderr.write(`\n${channel} release REFUSED. Resolve the blockers listed above.\n`);
    process.exit(1);
  }
  process.stdout.write(`publication gate: every ${channel} gate is green; release may publish.\n`);
}

const isEntryPoint = process.argv[1] !== undefined
  && fileURLToPath(import.meta.url) === process.argv[1];
if (isEntryPoint) main();
