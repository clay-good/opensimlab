/**
 * Every authored rapid-cycle point, held against the lesson that declares it.
 *
 * The format cannot catch the one mistake that matters most: an `actionType`
 * the lesson never sends. The engine drops an unknown action silently, so a
 * typo would leave a cycle that can only ever end in its directive, and no
 * test of the format would notice. The check here is behavioural instead — the
 * lesson's own expert reference path has to land the declared action inside the
 * declared window — so a point is only valid if the action a learner can
 * actually take closes it.
 */
import { describe, expect, it } from 'vitest';
import type { LearnerAction } from '@platform/kernel/protocol';
import type { Scenario } from '@anesthesia/scenarios/types';
import { isRecognitionObjective, validateScenario } from '@anesthesia/scenarios/schema';
import {
  isTheStep, rapidCycleMaturitySubjects, rapidCycleStartingSettings, rapidCycleStatus, resolveRapidCycle,
} from '@anesthesia/catalog/rapid-cycle';
import { AnesthesiaEngine } from '@anesthesia/engine';
import { objectiveFindings } from '@anesthesia/ui/Debrief';
import { EARLY_MH_FIXTURES } from '../../src/modules/anesthesia/early-malignant-hyperthermia-fixtures';
import { SCENARIOS } from '@anesthesia/scenarios';
import { EMERGENCY_MEDICINE_SCENARIOS } from '../../src/modules/emergency-medicine/scenarios';
import { CRITICAL_CARE_SCENARIOS } from '../../src/modules/critical-care/scenarios';
import { CARDIOLOGY_SCENARIOS } from '../../src/modules/cardiology/scenarios';
import { RESPIRATORY_MEDICINE_SCENARIOS } from '../../src/modules/respiratory-medicine/scenarios';
import { PEDIATRICS_SCENARIOS } from '../../src/modules/pediatrics/scenarios';
import { NEUROLOGY_SCENARIOS } from '../../src/modules/neurology/scenarios';
import { TOXICOLOGY_SCENARIOS } from '../../src/modules/toxicology/scenarios';
import { OBSTETRICS_SCENARIOS } from '../../src/modules/obstetrics/scenarios';
import { NEONATOLOGY_SCENARIOS } from '../../src/modules/neonatology/scenarios';
import { ENDOCRINE_METABOLIC_SCENARIOS } from '../../src/modules/endocrine-metabolic/scenarios';
import { RENAL_ELECTROLYTE_SCENARIOS } from '../../src/modules/renal-electrolyte/scenarios';
import { INFECTIOUS_DISEASE_SCENARIOS } from '../../src/modules/infectious-disease/scenarios';
import { MEDICAL_SURGICAL_NURSING_SCENARIOS } from '../../src/modules/medical-surgical-nursing/scenarios';
import { ONCOLOGY_SCENARIOS } from '../../src/modules/oncology/scenarios';
import { SURGERY_TRAUMA_SCENARIOS } from '../../src/modules/surgery-trauma/scenarios';
import { PERSISTENT_VF_CARDIAC_ARREST_FIXTURES } from '../../src/modules/anesthesia/persistent-vf-cardiac-arrest-fixtures';
import { PERIOPERATIVE_ANAPHYLAXIS_FIXTURES } from '../../src/modules/anesthesia/perioperative-anaphylaxis-fixtures';
import { LAST_FIXTURES } from '../../src/modules/anesthesia/local-anesthetic-systemic-toxicity-fixtures';
import { PERSISTENT_VF_FIXTURES } from '../../src/modules/emergency-medicine/persistent-vf-arrest-fixtures';
import { PERSISTENT_VF_DISPATCH } from '../../src/modules/emergency-medicine/persistent-vf-arrest';
import { PEA_ARREST_FIXTURES } from '../../src/modules/emergency-medicine/pea-arrest-fixtures';
import { PEA_ARREST_DISPATCH } from '../../src/modules/emergency-medicine/pea-arrest';
import { LARYNGOSPASM_FIXTURES } from '../../src/modules/anesthesia/laryngospasm-after-airway-stimulation-fixtures';
import { PNEUMOTHORAX_UNDER_POSITIVE_PRESSURE_FIXTURES } from '../../src/modules/anesthesia/pneumothorax-under-positive-pressure-fixtures';
import { VENOUS_AIR_EMBOLISM_FIXTURES } from '../../src/modules/anesthesia/venous-air-embolism-fixtures';
import { HIGH_SPINAL_AFTER_EPIDURAL_TOP_UP_FIXTURES } from '../../src/modules/anesthesia/high-spinal-after-epidural-top-up-fixtures';
import { BRONCHOSPASM_FIXTURES } from '../../src/modules/anesthesia/bronchospasm-fixtures';
import { OBSTRUCTIVE_PLEURAL_SHOCK_FIXTURES } from '../../src/modules/emergency-medicine/obstructive-shock-tension-pneumothorax-fixtures';
import { ARTERIAL_PRESSURE_TRANSDUCER_ARTIFACT_FIXTURES } from '../../src/modules/anesthesia/arterial-pressure-transducer-artifact-fixtures';
import { CAPNOGRAPHY_SAMPLING_LINE_OBSTRUCTION_FIXTURES } from '../../src/modules/anesthesia/capnography-sampling-line-obstruction-fixtures';
import { BLOOD_BANK_HANDOFF_FIXTURES } from '../../src/modules/anesthesia/blood-bank-handoff-fixtures';
import { AWARENESS_UNDER_PARALYSIS_FIXTURES } from '../../src/modules/anesthesia/awareness-under-paralysis-fixtures';
import { CIRCLE_SYSTEM_REBREATHING_FIXTURES } from '../../src/modules/anesthesia/circle-system-rebreathing-fixtures';
import { DILUTIONAL_COAGULOPATHY_FIXTURES } from '../../src/modules/anesthesia/dilutional-coagulopathy-fixtures';
import { OPIOID_INDUCED_VENTILATORY_IMPAIRMENT_FIXTURES } from '../../src/modules/anesthesia/opioid-induced-ventilatory-impairment-fixtures';
import { POST_EXTUBATION_OBSTRUCTION_FIXTURES } from '../../src/modules/anesthesia/post-extubation-obstruction-fixtures';
import { ROUTINE_INHALATIONAL_MAINTENANCE_FIXTURES } from '../../src/modules/anesthesia/routine-inhalational-maintenance-fixtures';

const ALL_SCENARIOS: readonly Scenario[] = [
  ...SCENARIOS, ...EMERGENCY_MEDICINE_SCENARIOS, ...CRITICAL_CARE_SCENARIOS, ...CARDIOLOGY_SCENARIOS,
  ...RESPIRATORY_MEDICINE_SCENARIOS, ...PEDIATRICS_SCENARIOS, ...NEUROLOGY_SCENARIOS,
  ...TOXICOLOGY_SCENARIOS, ...OBSTETRICS_SCENARIOS, ...NEONATOLOGY_SCENARIOS,
  ...ENDOCRINE_METABOLIC_SCENARIOS, ...RENAL_ELECTROLYTE_SCENARIOS, ...INFECTIOUS_DISEASE_SCENARIOS,
  ...MEDICAL_SURGICAL_NURSING_SCENARIOS, ...ONCOLOGY_SCENARIOS, ...SURGERY_TRAUMA_SCENARIOS,
];

type TimedAction = {
  readonly tick: number; readonly type: string;
  readonly payload?: Readonly<Record<string, unknown>>;
};

/** An emergency-medicine control list, resolved through the lesson's own dispatch map. */
const dispatched = (
  path: readonly (readonly [number, string])[],
  map: Readonly<Record<string, Omit<LearnerAction, 'tick'>>>,
): readonly TimedAction[] => path.map(([tick, control]) => ({ tick, ...map[control]! }));

/** Each lesson that declares a point, beside the reference path a learner is shown. */
const EXPERT_PATHS: Readonly<Record<string, readonly TimedAction[]>> = {
  'early-malignant-hyperthermia-during-volatile-anesthesia': EARLY_MH_FIXTURES.expert,
  'persistent-vf-cardiac-arrest': PERSISTENT_VF_CARDIAC_ARREST_FIXTURES.expert,
  'perioperative-anaphylaxis-after-antibiotic': PERIOPERATIVE_ANAPHYLAXIS_FIXTURES.expert,
  'local-anesthetic-systemic-toxicity': LAST_FIXTURES.expert,
  'persistent-vf-arrest': dispatched(PERSISTENT_VF_FIXTURES.expert, PERSISTENT_VF_DISPATCH),
  'pea-arrest': dispatched(PEA_ARREST_FIXTURES.expert, PEA_ARREST_DISPATCH),
  'laryngospasm-after-airway-stimulation': LARYNGOSPASM_FIXTURES.expert,
  'pneumothorax-under-positive-pressure': PNEUMOTHORAX_UNDER_POSITIVE_PRESSURE_FIXTURES.expert,
  'venous-air-embolism-during-line-removal': VENOUS_AIR_EMBOLISM_FIXTURES.expert,
  'high-spinal-after-epidural-top-up': HIGH_SPINAL_AFTER_EPIDURAL_TOP_UP_FIXTURES.expert,
  bronchospasm: BRONCHOSPASM_FIXTURES.expert,
  'arterial-pressure-transducer-artifact': ARTERIAL_PRESSURE_TRANSDUCER_ARTIFACT_FIXTURES.expert,
  'capnography-sampling-line-obstruction': CAPNOGRAPHY_SAMPLING_LINE_OBSTRUCTION_FIXTURES.expert,
  'blood-bank-handoff': BLOOD_BANK_HANDOFF_FIXTURES.expert,
  'awareness-under-paralysis': AWARENESS_UNDER_PARALYSIS_FIXTURES.expert,
  'circle-system-rebreathing': CIRCLE_SYSTEM_REBREATHING_FIXTURES.expert,
  'dilutional-coagulopathy': DILUTIONAL_COAGULOPATHY_FIXTURES.expert,
  'opioid-induced-ventilatory-impairment': OPIOID_INDUCED_VENTILATORY_IMPAIRMENT_FIXTURES.expert,
  'post-extubation-obstruction': POST_EXTUBATION_OBSTRUCTION_FIXTURES.expert,
  'routine-inhalational-maintenance': ROUTINE_INHALATIONAL_MAINTENANCE_FIXTURES.expert,
  'obstructive-shock-tension-pneumothorax':
    OBSTRUCTIVE_PLEURAL_SHOCK_FIXTURES.expert.map(([tick, dispatch]) => ({ tick, ...dispatch })),
};

/** An objective that measures a window and is not a recognition objective. */
const timedSteps = (scenario: Scenario) => scenario.metadata.objectives.filter((objective) =>
  /within \d+ (?:seconds|minutes)/.test(objective.measure) && !isRecognitionObjective(objective.id));

/**
 * The lessons a fixed decision tick cannot serve, each with the reason.
 *
 * This is the exemption list the build gate below reads, and it is deliberately
 * data rather than a skipped test: a new lesson cannot join it by accident, and
 * the reason has to stay true, which the test after the gate checks.
 */
const NOT_SCHEDULABLE: Readonly<Record<string, string>> = {
  // Empty since a point may anchor to the learner's own run with `when`. Malignant
  // hyperthermia, the lesson this list was made for, now declares one that way.
};

const DECLARING = ALL_SCENARIOS.filter((scenario) => (scenario.rapidCycle ?? []).length > 0);
const POINTS = DECLARING.flatMap((scenario) => (scenario.rapidCycle ?? [])
  .map((point) => [scenario.metadata.id, point, scenario] as const));

/**
 * Words that would turn a directive into a verdict on the learner. The lesson
 * may say what the protocol does; it may not say how the learner did.
 */
const VERDICT_WORDS = /\b(score|scored|grade|graded|pass|passed|failed|competent|proficient)\b/i;

describe('rapid-cycle coverage of timed protocol steps', () => {
  it('rehearses one step in every lesson that measures a window and can restore it', () => {
    const uncovered = ALL_SCENARIOS
      .filter((scenario) => timedSteps(scenario).length > 0 && (scenario.rapidCycle ?? []).length === 0)
      .map((scenario) => scenario.metadata.id);
    expect(uncovered.sort()).toEqual(Object.keys(NOT_SCHEDULABLE).sort());
  });

  it('holds each exemption to the reason it gives', () => {
    for (const [scenarioId, reason] of Object.entries(NOT_SCHEDULABLE)) {
      const scenario = ALL_SCENARIOS.find((entry) => entry.metadata.id === scenarioId);
      expect(scenario, scenarioId).toBeDefined();
      expect(reason.length).toBeGreaterThan(80);
      // The exemption rests on the measure pointing at something the timeline does not
      // schedule. If an author later rewrote these measures against a scheduled event, the
      // lesson would stop being exempt and this would say so.
      for (const objective of timedSteps(scenario!)) {
        expect(objective.measure, objective.id).toMatch(/first modeled rigidity/);
      }
      expect(scenario!.rapidCycle).toBeUndefined();
    }
  });

  /**
   * What is left, by name and with the reason each one is left.
   *
   * This used to be a count with a sentence about why some measures are hard.
   * A count cannot be checked: it says nothing about WHICH steps are missing,
   * so a step that becomes rehearsable stays unrehearsed and a step that should
   * never be rehearsed looks like a backlog item. Every remaining measure is
   * here with the reason it cannot be a fixed-tick, single-action cycle, and
   * the reason has to stay true.
   */
  const NOT_REHEARSABLE: Readonly<Record<string, string>> = {
    'dilutional-coagulopathy:reassess-coagulation-response':
      'Its verdict is the repeat panel\'s result, not the panel being sent: three plasma units, two '
      + 'red-cell units and a panel ten seconds later is a panel inside the window that the debrief '
      + 'scores not met, because the red cells diluted the plasma back. A cycle landing on the panel '
      + 'would call that a success, and one judging the result would show a learner who did repeat '
      + 'the panel the directive to repeat it. Its window also opens on the accepted plasma, which '
      + 'no state sample carries and which shares its action with the refused one.',
  };

  it('names every timed step it does not rehearse, and why', () => {
    const rehearsed = new Set(ALL_SCENARIOS.flatMap((scenario) =>
      (scenario.rapidCycle ?? []).map((point) => `${scenario.metadata.id}:${point.objectiveId}`)));
    const uncovered = ALL_SCENARIOS.flatMap((scenario) => timedSteps(scenario)
      .map((objective) => `${scenario.metadata.id}:${objective.id}`))
      .filter((key) => !rehearsed.has(key));
    expect(uncovered.sort()).toEqual(Object.keys(NOT_REHEARSABLE).sort());
    for (const reason of Object.values(NOT_REHEARSABLE)) {
      expect(reason.length).toBeGreaterThan(80);
    }
    expect(rehearsed.size).toBe(39);
  });

  it('holds the coagulation reassessment to the evidence its reason cites', () => {
    const scenario = ALL_SCENARIOS.find((entry) => entry.metadata.id === 'dilutional-coagulopathy')!;
    const product = (tick: number, productId: string, units: number): LearnerAction =>
      ({ tick, type: 'blood-product', payload: { productId, units } });
    const panel = (tick: number): LearnerAction => ({ tick, type: 'coagulation-labs', payload: {} });
    const actions: LearnerAction[] = [{ tick: 300, type: 'blood-bank-request', payload: {} }, panel(900),
      product(1200, 'fresh-frozen-plasma', 3), product(1210, 'packed-red-blood-cells', 2), panel(1300)];
    const engine = new AnesthesiaEngine({ scenario, seed: DILUTIONAL_COAGULOPATHY_FIXTURES.seed, practiceRegion: 'US' });
    const history: { tick: number; state: object }[] = [];
    const log: { tick: number; eventId: string }[] = [];
    for (let tick = 0; tick <= 1500; tick += 1) {
      for (const action of actions.filter((entry) => entry.tick === tick)) engine.apply(action);
      const frame = engine.step();
      log.push(...frame.events);
      if (frame.tick % 10 === 0) history.push({ tick: frame.tick, state: frame.state });
    }
    const plasma = log.find((entry) => entry.eventId.startsWith('blood-product-fresh-frozen-plasma-'))!;
    const repeat = log.find((entry) => entry.tick > plasma.tick && entry.eventId.startsWith('coagulation-labs-'))!;
    // The panel was sent, and accepted, inside the 60 seconds...
    expect(repeat.tick - plasma.tick).toBeLessThanOrEqual(600);
    // ...and the objective is still not met, on the result alone.
    const finding = objectiveFindings(scenario, history as never, 0, 0, actions, log as never)
      .find((entry) => entry.objectiveId === 'reassess-coagulation-response')!;
    expect(finding.outcome).toBe('not-met');
    // The plasma moment is not in the state a `when` anchor reads.
    expect(Object.keys(history[0]!.state)).not.toContain('freshFrozenPlasmaUnits');
    // That the error path's plasma at tick 700 is refused, though it is the same action as an
    // accepted one, is pinned in tests/integration/anesthesia-dilutional-coagulopathy-runs.test.ts.
  });
});

/** The expert run's state samples, once a second, for resolving a `when` anchor. */
function expertHistory(scenarioId: string, actions: readonly TimedAction[]) {
  const scenario = ALL_SCENARIOS.find((entry) => entry.metadata.id === scenarioId)!;
  const seed = scenarioId === EARLY_MH_FIXTURES.scenarioId ? EARLY_MH_FIXTURES.seed : 1;
  const engine = new AnesthesiaEngine({ scenario, seed, practiceRegion: 'US' });
  const ordered = [...actions].sort((a, b) => a.tick - b.tick);
  const last = Math.max(0, ...ordered.map((action) => action.tick)) + 1200;
  const history: { tick: number; state: Readonly<Record<string, number>> }[] = [];
  let next = 0;
  for (let tick = 0; tick <= last; tick += 1) {
    while (ordered[next]?.tick === tick) {
      engine.apply({ ...ordered[next]!, payload: ordered[next]!.payload ?? {} } as never); next += 1;
    }
    const frame = engine.step();
    if (frame.tick % 10 === 0) history.push({ tick: frame.tick, state: frame.state as Readonly<Record<string, number>> });
  }
  return history;
}

describe('authored rapid-cycle points', () => {
  it('are declared by the lessons this test covers, and only those', () => {
    expect(DECLARING.map((scenario) => scenario.metadata.id).sort())
      .toEqual(Object.keys(EXPERT_PATHS).sort());
  });

  it.each(POINTS.map(([scenarioId, point, scenario]) => [`${scenarioId}/${point.id}`, scenarioId, point, scenario] as const))(
    '%s lands on its lesson\'s expert path inside its own window',
    (_, scenarioId, declared, scenario) => {
      const expert = EXPERT_PATHS[scenarioId]!;
      // A point anchored with `when` opens where the expert run itself reaches the state.
      const point = declared.when === undefined ? declared
        : resolveRapidCycle(declared, expertHistory(scenarioId, expert))!;
      expect(point, `${declared.id} never reaches its anchor on the expert path`).toBeDefined();
      const closes = point.atTick + point.windowTicks;
      expect(rapidCycleStatus(point, expert, closes + 1, rapidCycleStartingSettings(scenario, declared)))
        .toBe('landed');
      // Not merely present somewhere in the run: the window is what it claims, and a
      // declared payload has to be the one the expert path actually sent.
      expect(expert.some((action) => action.tick >= point.atTick && action.tick <= closes
        && isTheStep(point, action))).toBe(true);
      // A point whose action type reaches the window more than once has to say which of them
      // is the step, or the other one could close the cycle. Outside the window nothing can.
      const inWindow = expert.filter((action) => action.type === point.actionType
        && action.tick >= point.atTick && action.tick <= closes);
      if (inWindow.length > 1) expect(point.actionPayload ?? point.actionAtLeast).toBeDefined();
    },
  );

  it.each(POINTS.map(([scenarioId, point, scenario]) => [`${scenarioId}/${point.id}`, point, scenario] as const))(
    '%s serves a declared, non-recognition objective and cites this lesson\'s own sources',
    (_, point, scenario) => {
      expect(validateScenario(scenario)).toEqual([]);
      expect(scenario.metadata.objectives.map((objective) => objective.id)).toContain(point.objectiveId);
      expect(isRecognitionObjective(point.objectiveId)).toBe(false);
      // The locator has to point into a source this lesson actually cites. A year is the
      // usual handle; for an undated document — an obstetric handbook section, say — the
      // section designation is the only one there is, and it identifies the page just as well.
      const handles = [...point.sourceLocator.matchAll(/\b(?:(?:19|20)\d{2}|\d+-\d+)\b/g)]
        .map((match) => match[0]);
      expect(handles.length).toBeGreaterThan(0);
      const sources = scenario.metadata.clinicalReview.sources.join(' ');
      expect(handles.some((handle) => sources.includes(handle))).toBe(true);
    },
  );

  it.each(POINTS.map(([scenarioId, point, scenario]) => [`${scenarioId}/${point.id}`, point, scenario] as const))(
    '%s is registered as a tutor rule at its lesson\'s own version and status',
    (_, point, scenario) => {
      const subjects = rapidCycleMaturitySubjects([scenario], 'any-module');
      const subject = subjects.find((entry) => entry.subjectId === `${scenario.metadata.id}-${point.id}`);
      expect(subject).toBeDefined();
      expect(subject).toMatchObject({
        subjectKind: 'tutor-rule',
        contentVersion: scenario.metadata.version,
        status: scenario.metadata.maturity,
      });
      expect(subject!.evidence).toContain(point.sourceLocator);
      // A point id is unique only inside its lesson, so the subject id carries both.
      expect(subject!.subjectId).toMatch(/^[A-Za-z0-9-]+$/);
    },
  );

  it('registers nothing for a lesson that declares no point', () => {
    const without = ALL_SCENARIOS.find((scenario) => (scenario.rapidCycle ?? []).length === 0)!;
    expect(rapidCycleMaturitySubjects([without], 'any-module')).toEqual([]);
  });

  it.each(POINTS.map(([scenarioId, point]) => [`${scenarioId}/${point.id}`, point] as const))(
    '%s gives a directive, not a verdict',
    (_, point) => {
      expect(point.directive.length).toBeLessThanOrEqual(160);
      expect(point.directive).not.toMatch(VERDICT_WORDS);
      expect(point.cycleCap).toBeGreaterThanOrEqual(3);
      expect(point.cycleCap).toBeLessThanOrEqual(6);
    },
  );
});

/**
 * The malignant-hyperthermia trigger step, held against its own debrief.
 *
 * Its measure is five settings in effect when the window closes, one of them a
 * product. Each case below is scored twice, once by the lesson's debrief and once
 * by the cycle, and the two have to agree: a cycle that landed where the debrief
 * says not met, or missed where it says met, would teach the wrong thing.
 */
describe('the malignant-hyperthermia trigger point measures what its objective measures', () => {
  const scenario = ALL_SCENARIOS.find((entry) =>
    entry.metadata.id === 'early-malignant-hyperthermia-during-volatile-anesthesia')!;
  const declared = scenario.rapidCycle!.find((point) => point.objectiveId === 'stop-trigger-and-hyperventilate')!;
  const ONSET = 3000;
  const sample = (tick: number, muscleRigidityFraction: number) => ({
    tick, state: { muscleRigidityFraction, etco2MmHg: 40, heartRateBpm: 80, coreTemperatureC: 36.7 },
    concentrations: [], attribution: [], alarms: [],
  });
  const history = [sample(0, 0), sample(ONSET, 0.2), sample(ONSET + 1200, 0.2)];
  const vent = (tick: number, payload: Record<string, unknown>): LearnerAction =>
    ({ tick, type: 'ventilator', payload: payload as LearnerAction['payload'] });
  const maintenance = vent(60, { fio2: 1, delivering: true, tidalVolumeMl: 500, respiratoryRateBpm: 12,
    freshGasFlowLPerMin: 2, sevofluranePercent: 2 });
  const bundle = (at: number, overrides: Record<string, unknown> = {}) =>
    vent(at, { sevofluranePercent: 0, fio2: 1, freshGasFlowLPerMin: 10, respiratoryRateBpm: 24, ...overrides });

  it('holds minute ventilation to twice this lesson\'s own starting ventilator', () => {
    const { tidalVolumeMl, respiratoryRateBpm } = scenario.equipment.ventilator;
    expect(declared.productAtLeast).toEqual({
      fields: ['tidalVolumeMl', 'respiratoryRateBpm'], minimum: 2 * tidalVolumeMl * respiratoryRateBpm,
    });
  });

  it.each([
    ['each setting in its own action', [
      vent(ONSET + 10, { sevofluranePercent: 0 }), vent(ONSET + 20, { fio2: 1 }),
      vent(ONSET + 30, { freshGasFlowLPerMin: 10 }), vent(ONSET + 40, { tidalVolumeMl: 600 }),
      vent(ONSET + 50, { respiratoryRateBpm: 20 }), vent(ONSET + 60, { delivering: true }),
    ], 'met'],
    ['the rate doubled on the tidal volume set at induction', [maintenance, bundle(ONSET + 20)], 'met'],
    ['the rate doubled on the starting tidal volume, never touched', [
      vent(ONSET + 10, { delivering: true }), bundle(ONSET + 20)], 'met'],
    ['a deeper breath instead of a faster rate', [maintenance,
      bundle(ONSET + 20, { tidalVolumeMl: 1000, respiratoryRateBpm: 12 })], 'met'],
    ['the last tick of the window', [maintenance, bundle(ONSET + 600)], 'met'],
    ['minute ventilation just short of twice', [maintenance, bundle(ONSET + 20, { respiratoryRateBpm: 23 })], 'not-met'],
    ['one tick late', [maintenance, bundle(ONSET + 601)], 'not-met'],
    ['the vaporizer turned down, not off', [maintenance, bundle(ONSET + 20, { sevofluranePercent: 0.5 })], 'not-met'],
    ['oxygen at 90%', [maintenance, bundle(ONSET + 20, { fio2: 0.9 })], 'not-met'],
    ['flow below 10 L/min', [maintenance, bundle(ONSET + 20, { freshGasFlowLPerMin: 8 })], 'not-met'],
    ['every setting but no breath delivery', [bundle(ONSET + 20)], 'not-met'],
    ['delivery stopped before anything else changed', [maintenance,
      vent(ONSET + 10, { delivering: false }), bundle(ONSET + 20)], 'not-met'],
  ] as const)('%s: the debrief and the cycle agree', (_, actions, outcome) => {
    const debrief = objectiveFindings(scenario, history as never, 0, 0, actions)
      .find((entry) => entry.objectiveId === declared.objectiveId)!;
    expect(debrief.outcome).toBe(outcome);
    const point = resolveRapidCycle(declared, history)!;
    expect(point.atTick + point.windowTicks).toBe(ONSET + 600);
    const status = rapidCycleStatus(point, actions, point.atTick + point.windowTicks + 1,
      rapidCycleStartingSettings(scenario, declared));
    expect(status).toBe(outcome === 'met' ? 'landed' : 'missed');
  });
});
