/**
 * The labs a blind draw may hand out (deliberate-practice-loop → blind draw). The rule lives in
 * `src/modules/anesthesia/catalog/recognition-labs.ts`; this pins what it gives today in both
 * directions, so a lab that starts naming itself (or stops) is noticed rather than silently moved.
 */
import { describe, expect, it } from 'vitest';
import { FACILITATED_SCENARIOS } from '@platform/facilitation/scenario-catalog';
import { NAMES_ITSELF_IN_SESSION, isRecognitionLab, namesLab, namingWords } from '@anesthesia/catalog/recognition-labs';
import { TUTOR_RULES } from '@anesthesia/tutor/guidance';
import { AnesthesiaEngine } from '@anesthesia/engine';
import type { LearnerAction } from '@platform/kernel/protocol';
import type { Scenario } from '@anesthesia/scenarios/types';
import { ROUTINE_INDUCTION_FIXTURES } from '../../src/modules/anesthesia/routine-induction-fixtures';
import { RAPID_DESATURATION_FIXTURES } from '../../src/modules/anesthesia/rapid-desaturation-fixtures';
import { HYPOTENSION_AFTER_INDUCTION_FIXTURES } from '../../src/modules/anesthesia/hypotension-after-induction-fixtures';
import { BRONCHOSPASM_FIXTURES } from '../../src/modules/anesthesia/bronchospasm-fixtures';
import { UNEXPECTED_HEMORRHAGE_FIXTURES } from '../../src/modules/anesthesia/unexpected-intraoperative-hemorrhage-fixtures';
import { RAPID_SEQUENCE_INDUCTION_FIXTURES } from '../../src/modules/anesthesia/rapid-sequence-induction-fixtures';
import { AWARENESS_UNDER_PARALYSIS_FIXTURES } from '../../src/modules/anesthesia/awareness-under-paralysis-fixtures';
import { EMERGENCE_RESIDUAL_BLOCKADE_FIXTURES } from '../../src/modules/anesthesia/emergence-with-residual-blockade-fixtures';
import { OPIOID_INDUCED_VENTILATORY_IMPAIRMENT_FIXTURES } from '../../src/modules/anesthesia/opioid-induced-ventilatory-impairment-fixtures';
import { HYPOTHERMIA_AND_REWARMING_FIXTURES } from '../../src/modules/anesthesia/hypothermia-and-rewarming-fixtures';
import { ROUTINE_GERIATRIC_INDUCTION_FIXTURES } from '../../src/modules/anesthesia/routine-geriatric-induction-fixtures';
import { ROUTINE_PEDIATRIC_INHALATIONAL_INDUCTION_FIXTURES } from '../../src/modules/anesthesia/routine-pediatric-inhalational-induction-fixtures';
import type { LessonTray } from '@anesthesia/ui/lesson-tray';
import { ANESTHESIA_TRAYS } from '@anesthesia/trays';
import { CARDIOLOGY_TRAYS } from '../../src/modules/cardiology/trays';
import { CRITICAL_CARE_TRAYS } from '../../src/modules/critical-care/trays';
import { EMERGENCY_MEDICINE_TRAYS } from '../../src/modules/emergency-medicine/trays';
import { ENDOCRINE_METABOLIC_TRAYS } from '../../src/modules/endocrine-metabolic/trays';
import { INFECTIOUS_DISEASE_TRAYS } from '../../src/modules/infectious-disease/trays';
import { MEDICAL_SURGICAL_NURSING_TRAYS } from '../../src/modules/medical-surgical-nursing/trays';
import { NEONATOLOGY_TRAYS } from '../../src/modules/neonatology/trays';
import { NEUROLOGY_TRAYS } from '../../src/modules/neurology/trays';
import { OBSTETRICS_TRAYS } from '../../src/modules/obstetrics/trays';
import { ONCOLOGY_TRAYS } from '../../src/modules/oncology/trays';
import { PEDIATRICS_TRAYS } from '../../src/modules/pediatrics/trays';
import { RENAL_ELECTROLYTE_TRAYS } from '../../src/modules/renal-electrolyte/trays';
import { RESPIRATORY_MEDICINE_TRAYS } from '../../src/modules/respiratory-medicine/trays';
import { SURGERY_TRAUMA_TRAYS } from '../../src/modules/surgery-trauma/trays';
import { TOXICOLOGY_TRAYS } from '../../src/modules/toxicology/trays';

const TRAYS: Readonly<Record<string, readonly LessonTray[]>> = {
  anesthesia: ANESTHESIA_TRAYS, cardiology: CARDIOLOGY_TRAYS, 'critical-care': CRITICAL_CARE_TRAYS,
  'emergency-medicine': EMERGENCY_MEDICINE_TRAYS, 'endocrine-metabolic': ENDOCRINE_METABOLIC_TRAYS,
  'infectious-disease': INFECTIOUS_DISEASE_TRAYS, 'medical-surgical-nursing': MEDICAL_SURGICAL_NURSING_TRAYS,
  neonatology: NEONATOLOGY_TRAYS, neurology: NEUROLOGY_TRAYS, obstetrics: OBSTETRICS_TRAYS, oncology: ONCOLOGY_TRAYS,
  pediatrics: PEDIATRICS_TRAYS, 'renal-electrolyte': RENAL_ELECTROLYTE_TRAYS,
  'respiratory-medicine': RESPIRATORY_MEDICINE_TRAYS, 'surgery-trauma': SURGERY_TRAUMA_TRAYS, toxicology: TOXICOLOGY_TRAYS,
};

/** What the rule gives on December 13, 2026: eleven labs. */
const DRAWABLE = [
  'anesthesia:routine-induction', 'anesthesia:rapid-desaturation', 'anesthesia:hypotension-after-induction',
  'anesthesia:bronchospasm', 'anesthesia:unexpected-intraoperative-hemorrhage', 'anesthesia:rapid-sequence-induction',
  'anesthesia:awareness-under-paralysis',
  'anesthesia:opioid-induced-ventilatory-impairment', 'anesthesia:hypothermia-and-rewarming',
  'anesthesia:routine-geriatric-induction', 'anesthesia:routine-pediatric-inhalational-induction',
];

interface Fixtures {
  readonly scenarioId: string; readonly seed: number; readonly ticks: number;
  readonly noAction: readonly LearnerAction[]; readonly expert: readonly LearnerAction[];
  readonly commonError: readonly LearnerAction[]; readonly recovery: readonly LearnerAction[];
}
const FIXTURES = [
  ROUTINE_INDUCTION_FIXTURES, RAPID_DESATURATION_FIXTURES, HYPOTENSION_AFTER_INDUCTION_FIXTURES, BRONCHOSPASM_FIXTURES,
  UNEXPECTED_HEMORRHAGE_FIXTURES, RAPID_SEQUENCE_INDUCTION_FIXTURES, AWARENESS_UNDER_PARALYSIS_FIXTURES,
  EMERGENCE_RESIDUAL_BLOCKADE_FIXTURES, OPIOID_INDUCED_VENTILATORY_IMPAIRMENT_FIXTURES, HYPOTHERMIA_AND_REWARMING_FIXTURES,
  ROUTINE_GERIATRIC_INDUCTION_FIXTURES, ROUTINE_PEDIATRIC_INHALATIONAL_INDUCTION_FIXTURES,
] as unknown as readonly Fixtures[];

/**
 * Log lines that use a naming word but answer the learner's own act of naming the cause: holding
 * further opioid, or starting active warming. By then the learner has recognised it; that is the
 * point of the lab, not a leak.
 */
const ANSWERS_THE_LEARNERS_OWN_ACT = new Set(['further-opioid-held', 'forced-air-warming-started']);

/** Every log line, on every reference path, that uses a naming word of the lab's title. */
function namingLines(scenario: Scenario, fixtures: Fixtures) {
  const words = namingWords(scenario.metadata.title);
  const lines: { path: string; id: string; message: string }[] = [];
  for (const path of ['noAction', 'expert', 'commonError', 'recovery'] as const) {
    const actions = [...fixtures[path]].sort((a, b) => a.tick - b.tick);
    const engine = new AnesthesiaEngine({ scenario, seed: fixtures.seed, practiceRegion: 'US' });
    let next = 0;
    for (let tick = 0; tick < fixtures.ticks; tick += 1) {
      while (actions[next] && actions[next]!.tick <= engine.tick) { engine.apply(actions[next]!); next += 1; }
      for (const event of engine.step().events) {
        const message = event.message.toLowerCase();
        if (words.some((word) => new RegExp(`\\b${word}`).test(message))) {
          lines.push({ path, id: event.eventId.replace(/-\d+$/, ''), message: event.message });
        }
      }
    }
  }
  return lines;
}

const scenarioOf = (id: string) => FACILITATED_SCENARIOS
  .find(({ moduleRoute, scenario }) => moduleRoute === 'anesthesia' && scenario.metadata.id === id)!.scenario;

describe('the labs a blind draw may hand out', () => {
  it('covers every module', () => {
    expect(Object.keys(TRAYS).sort()).toEqual([...new Set(FACILITATED_SCENARIOS.map((entry) => entry.moduleRoute))].sort());
  });

  it('is exactly the pinned set', () => {
    const drawable = FACILITATED_SCENARIOS
      .filter(({ moduleRoute, scenario }) => isRecognitionLab(scenario, TRAYS[moduleRoute]!))
      .map(({ moduleRoute, scenario }) => `${moduleRoute}:${scenario.metadata.id}`);
    expect(drawable.sort()).toEqual([...DRAWABLE].sort());
  });

  it('leaves out a lab whose own narration names it, and one a tray serves', () => {
    const anaphylaxis = FACILITATED_SCENARIOS.find(({ scenario }) => scenario.metadata.id === 'perioperative-anaphylaxis-after-antibiotic')!;
    expect(isRecognitionLab(anaphylaxis.scenario, ANESTHESIA_TRAYS)).toBe(false);
    const stemi = FACILITATED_SCENARIOS.find(({ moduleRoute, scenario }) => moduleRoute === 'emergency-medicine' && scenario.metadata.id === 'stemi')!;
    expect(EMERGENCY_MEDICINE_TRAYS.some((tray) => tray.supports(stemi.scenario))).toBe(true);
    expect(isRecognitionLab(stemi.scenario, EMERGENCY_MEDICINE_TRAYS)).toBe(false);
  });

  it('runs every drawable lab through the engine, and no log line names it unless the learner already did', () => {
    const drawable = DRAWABLE.map((key) => key.split(':')[1]!);
    expect(FIXTURES.map((fixtures) => fixtures.scenarioId).filter((id) => drawable.includes(id)).sort()).toEqual([...drawable].sort());
    for (const fixtures of FIXTURES.filter((entry) => drawable.includes(entry.scenarioId))) {
      const lines = namingLines(scenarioOf(fixtures.scenarioId), fixtures);
      // With nobody acting, the problem unfolds and nothing names it.
      expect(lines.filter((line) => line.path === 'noAction'), fixtures.scenarioId).toEqual([]);
      expect(lines.filter((line) => !ANSWERS_THE_LEARNERS_OWN_ACT.has(line.id)), fixtures.scenarioId).toEqual([]);
    }
  });

  it('keeps out each lab listed as naming itself in session, and still finds the line that does', () => {
    for (const id of Object.keys(NAMES_ITSELF_IN_SESSION)) {
      const fixtures = FIXTURES.find((entry) => entry.scenarioId === id)!;
      const unasked = namingLines(scenarioOf(id), fixtures).filter((line) => !ANSWERS_THE_LEARNERS_OWN_ACT.has(line.id));
      expect(unasked.length, id).toBeGreaterThan(0);
      expect(isRecognitionLab(scenarioOf(id), ANESTHESIA_TRAYS)).toBe(false);
    }
  });

  /**
   * The tutor speaks on the guided and coached settings, which a drawn lab keeps. In a blind
   * session the cockpit holds back any prompt that `namesLab` flags; this pins which prompts
   * those are, so a new prompt that names a drawable lab is seen rather than shown.
   */
  it('knows exactly which tutor prompts would name a drawable lab, so the cockpit can hold them back', () => {
    const naming = DRAWABLE.flatMap((key) => {
      const scenario = scenarioOf(key.split(':')[1]!);
      return TUTOR_RULES.filter((rule) => namesLab(`${rule.prompt.suggestion} ${rule.prompt.because}`, scenario))
        .map((rule) => `${scenario.metadata.id}:${rule.prompt.id}`);
    });
    expect(naming).toEqual(['hypotension-after-induction:wait-for-effect-site']);
  });

  it('does not count a general title word as naming', () => {
    expect(namingWords('Rapid desaturation in an obese patient during induction')).not.toContain('patient');
    expect(namingWords('Rapid desaturation in an obese patient during induction')).toContain('desaturation');
  });
});
