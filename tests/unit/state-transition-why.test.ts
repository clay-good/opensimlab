/**
 * The Why panel for state-transition lessons (knowledge-layer → the Why panel across fidelity
 * classes). A lesson that declares a transition table must say, for every state it can be in,
 * what moved it there and on whose authority: a source locator, or a plain teaching-convention
 * label. Surgery and trauma's ten lessons are the pilot.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { EngineEvent } from '@platform/kernel/protocol';
import type { Scenario, ScenarioStateTransitions } from '@anesthesia/scenarios/types';
import { validateScenario } from '@anesthesia/scenarios/schema';
import { AnesthesiaEngine } from '@anesthesia/engine';
import { transitionRecord } from '@anesthesia/ui/transition-record';
import { SURGERY_TRAUMA_SCENARIOS } from '../../src/modules/surgery-trauma/scenarios';
import { INFECTIOUS_DISEASE_SCENARIOS } from '../../src/modules/infectious-disease/scenarios';
import { MEDICAL_SURGICAL_NURSING_SCENARIOS } from '../../src/modules/medical-surgical-nursing/scenarios';
import { ONCOLOGY_SCENARIOS } from '../../src/modules/oncology/scenarios';
import { RENAL_ELECTROLYTE_SCENARIOS } from '../../src/modules/renal-electrolyte/scenarios';
import { CARDIOLOGY_SCENARIOS } from '../../src/modules/cardiology/scenarios';
import { AF_RVR_FIXTURES } from '../../src/modules/cardiology/af-rvr-fixtures';
import { ENDOCRINE_METABOLIC_SCENARIOS } from '../../src/modules/endocrine-metabolic/scenarios';
import { UNSPOKEN_DOUBT_FIXTURES } from '../../src/modules/surgery-trauma/unspoken-doubt-fixtures';
import { UNSPOKEN_DOUBT_TAKEOVER_TICKS } from '../../src/modules/surgery-trauma/unspoken-doubt';

/** The modules whose lessons declare tables so far, all of them, with their scenarios. */
const COVERED: Record<string, readonly Scenario[]> = {
  'surgery-trauma': SURGERY_TRAUMA_SCENARIOS,
  'medical-surgical-nursing': MEDICAL_SURGICAL_NURSING_SCENARIOS,
  oncology: ONCOLOGY_SCENARIOS,
  'infectious-disease': INFECTIOUS_DISEASE_SCENARIOS,
  'renal-electrolyte': RENAL_ELECTROLYTE_SCENARIOS,
  // DKA resolution and HHS osmolality change state inside the engine, not in a lesson class.
  'endocrine-metabolic': ENDOCRINE_METABOLIC_SCENARIOS.filter((scenario) =>
    !['dka-resolution-transition', 'hhs-osmolality-trajectory'].includes(scenario.metadata.id)),
};
const DECLARING = Object.entries(COVERED).flatMap(([module, scenarios]) =>
  scenarios.map((scenario) => [module, scenario] as const));

/** The lesson class that runs a scenario: the one module file with `advance()` that names its id. */
function lessonSource(module: string, scenario: Scenario) {
  const dir = `src/modules/${module}`;
  const matches = readdirSync(dir).filter((name) => name.endsWith('.ts'))
    .map((name) => readFileSync(join(dir, name), 'utf8'))
    .filter((source) => source.includes('\n  advance(tick') && source.includes(`'${scenario.metadata.id}'`));
  expect(matches, scenario.metadata.id).toHaveLength(1);
  return matches[0]!;
}

/**
 * Every event that changes a lesson's state: the ids `advance()` emits, and the id an action
 * emits right after it calls `change()`.
 */
function stateChangingEvents(source: string) {
  const advance = source.slice(source.indexOf('\n  advance(tick'), source.indexOf('\n  apply(action'));
  const apply = source.slice(source.indexOf('\n  apply(action'));
  const actions = [...apply.matchAll(/this\.change\(\(\) => \{[\s\S]*?\}\);\s*return emit\('([a-z-]+)'/g)]
    .map((match) => match[1]!);
  // Every change() an action makes must be read: one this pattern misses would pass silently.
  expect(actions.length, 'an apply() change() not followed by its emit').toBe((apply.match(/this\.change\(/g) ?? []).length);
  return [...[...advance.matchAll(/id: '([a-z-]+)'/g)].map((match) => match[1]!), ...actions];
}

function withTable(table: unknown): Scenario {
  return { ...SURGERY_TRAUMA_SCENARIOS[0]!, stateTransitions: table } as Scenario;
}

const entry = (eventId: string, tick: number, message = 'logged'): EngineEvent =>
  ({ tick, severity: 'warning', category: 'assessment', eventId: `lesson-${eventId}-${tick}`, message });

const TABLE: ScenarioStateTransitions = {
  initial: { state: 'The opening state', sourceLocator: 'Source one, table 2' },
  transitions: [
    { eventId: 'round-completed', to: 'A further round', trigger: 'The round was repeated.', teachingConvention: true },
    { eventId: 'handoff', to: 'Handed off', trigger: 'The learner handed off.', sourceLocator: 'Source two, page 4' },
  ],
};

describe('the state-transition table contract', () => {
  it('refuses a transition with neither a source locator nor the teaching-convention flag', () => {
    const errors = validateScenario(withTable({ initial: { state: 'Opening', teachingConvention: true },
      transitions: [{ eventId: 'round-completed', to: 'Next state', trigger: 'Something was observed.' }] }));
    expect(errors.map((error) => error.rule)).toContain('oneOf');
    expect(errors.find((error) => error.rule === 'oneOf')!.message).toContain('neither a source locator');
  });

  it('refuses one that claims both, and an opening state with neither', () => {
    const errors = validateScenario(withTable({ initial: { state: 'Opening' },
      transitions: [{ eventId: 'round-completed', to: 'Next state', trigger: 'Something was observed.',
        sourceLocator: 'A source, table 1', teachingConvention: true }] }));
    expect(errors.filter((error) => error.rule === 'oneOf').map((error) => error.pointer).sort())
      .toEqual(['/stateTransitions/initial', '/stateTransitions/transitions/0']);
  });

  it('refuses a duplicated event, an over-long state or trigger, and a false flag', () => {
    const row = { eventId: 'round-completed', to: 'Next state', trigger: 'Something was observed.', teachingConvention: true };
    const errors = validateScenario(withTable({ initial: { state: 'Opening', teachingConvention: true },
      transitions: [row, { ...row, to: 'x'.repeat(81), trigger: 'y'.repeat(161) },
        { eventId: 'other', to: 'Other state', trigger: 'Something else.', sourceLocator: 'A source, page 1', teachingConvention: false }] }));
    const rules = errors.map((error) => `${error.pointer} ${error.rule}`);
    expect(rules).toContain('/stateTransitions/transitions/1 unique');
    expect(rules).toContain('/stateTransitions/transitions/1/to maxLength');
    expect(rules).toContain('/stateTransitions/transitions/1/trigger maxLength');
    expect(rules).toContain('/stateTransitions/transitions/2/teachingConvention enum');
  });
});

describe('the transition record', () => {
  it('names the opening state and its source before anything has happened', () => {
    expect(transitionRecord(TABLE, [entry('reassess', 5)])).toEqual({
      state: 'The opening state', sourceLocator: 'Source one, table 2', teachingConvention: false });
  });

  it('names the latest change, the state it left, its logged trigger and tick, and its authority', () => {
    const log = [entry('round-completed', 100, 'The round.'), entry('handoff-refused', 150), entry('handoff', 200, 'Handed.')];
    expect(transitionRecord(TABLE, log)).toEqual({
      state: 'Handed off', previous: 'A further round', trigger: 'The learner handed off.',
      observed: 'Handed.', atTick: 200, sourceLocator: 'Source two, page 4', teachingConvention: false });
  });

  // `handoff-refused` must not read as `handoff`: the engine's id carries the entry's own tick,
  // so only an exact suffix counts.
  it('does not mistake a refused handoff for a handoff', () => {
    const record = transitionRecord(TABLE, [entry('round-completed', 100), entry('handoff-refused', 150)]);
    expect(record.state).toBe('A further round');
    expect(record.teachingConvention).toBe(true);
  });
});

describe('the declared tables', () => {
  it.each(Object.keys(COVERED))('cover every lesson in %s, and every table validates', (module) => {
    for (const scenario of COVERED[module]!) {
      expect(scenario.stateTransitions, scenario.metadata.id).toBeDefined();
      expect(validateScenario(scenario).filter((error) => error.pointer.startsWith('/stateTransitions')),
        scenario.metadata.id).toEqual([]);
    }
  });

  // A row for an event the lesson never emits would leave the panel stuck in the state before;
  // a state-changing event with no row would leave it naming a state the lesson has left.
  it.each(DECLARING.map(([module, scenario]) => [scenario.metadata.id, module, scenario] as const))(
    '%s declares only events its lesson emits, and every state-changing one',
    (_, module, scenario) => {
      const source = lessonSource(module, scenario);
      const emitted = new Set([...source.matchAll(/(?:id: |emit\()'([a-z-]+)'/g)].map((match) => match[1]!));
      const declared = scenario.stateTransitions!.transitions.map((row) => row.eventId);
      for (const id of declared) expect(emitted, id).toContain(id);
      const changing = stateChangingEvents(source);
      expect(changing.length).toBeGreaterThan(0);
      for (const id of changing) expect(declared, id).toContain(id);
      expect(declared).toContain('handoff');
    });

  // A lesson whose limitations say its presentation is authored cannot cite a source for its
  // opening state; a source is for a published rule, such as a guideline's time ceiling.
  it('labels every authored opening state a teaching convention', () => {
    for (const [, scenario] of DECLARING) {
      expect((scenario.metadata.limitations ?? []).some((id) => id.includes('authored')), scenario.metadata.id).toBe(true);
      expect(scenario.stateTransitions!.initial.teachingConvention, scenario.metadata.id).toBe(true);
    }
  });

  it('cites a source only for a row whose locator names a source the scenario declares', () => {
    for (const [, scenario] of DECLARING) {
      const sources = scenario.metadata.clinicalReview.sources.join(' ');
      for (const row of scenario.stateTransitions!.transitions.filter((entry) => entry.sourceLocator)) {
        const cited = row.sourceLocator!.split(/[ (:]/)[0]!;
        expect(sources, `${scenario.metadata.id}/${row.eventId}`).toContain(cited);
      }
    }
  });
});

/**
 * Lessons the shared engine runs itself, with no lesson class. The engine logs their steps as
 * `<prefix>-<event>-<tick>`, the same shape the panel reads, so a table is all they need.
 */
const ENGINE_DRIVEN = [
  { scenario: CARDIOLOGY_SCENARIOS.find((entry) => entry.metadata.id === AF_RVR_FIXTURES.scenarioId)!, prefix: 'af-rvr' },
];

describe('engine-driven lessons', () => {
  const engine = readFileSync('src/modules/anesthesia/engine.ts', 'utf8');

  it.each(ENGINE_DRIVEN.map((entry) => [entry.scenario.metadata.id, entry] as const))(
    '%s declares every step the engine logs for it, and nothing else', (_, { scenario, prefix }) => {
      expect(validateScenario(scenario).filter((error) => error.pointer.startsWith('/stateTransitions'))).toEqual([]);
      const logged = [...engine.matchAll(new RegExp(`\`${prefix}-([a-z-]+)-\\$\\{this\\.currentTick\\}\``, 'g'))]
        .map((match) => match[1]!).filter((id) => !id.endsWith('refused'));
      expect(logged.length).toBeGreaterThan(0);
      expect(scenario.stateTransitions!.transitions.map((row) => row.eventId).sort()).toEqual([...new Set(logged)].sort());
    });

  it('follows the af-rvr expert run through the real engine to its last step', () => {
    const scenario = ENGINE_DRIVEN[0]!.scenario;
    const engine = new AnesthesiaEngine({ scenario, seed: AF_RVR_FIXTURES.seed, practiceRegion: 'US' });
    const log: EngineEvent[] = [];
    const actions = AF_RVR_FIXTURES.expert;
    let next = 0;
    for (let tick = 0; tick <= 10; tick += 1) {
      while (actions[next]?.[0] === tick) {
        engine.apply({ type: 'af-rvr-response', payload: { action: actions[next]![1] }, tick } as never);
        next += 1;
      }
      log.push(...engine.step().events);
    }
    const record = transitionRecord(scenario.stateTransitions!, log);
    expect(record.state).toBe('Reassessed: rate slower, follow-up owned');
    expect(record.previous).toBe('Stroke prevention and cardioversion context reviewed');
  });
});

describe('the surgery and trauma pilot through the real engine', () => {
  // The whole chain through the real engine, for the lesson whose clock is short enough to run.
  function run(actions: readonly (readonly [number, string])[], until: number) {
    const scenario = SURGERY_TRAUMA_SCENARIOS.find((entry) => entry.metadata.id === UNSPOKEN_DOUBT_FIXTURES.scenarioId)!;
    const engine = new AnesthesiaEngine({ scenario, seed: UNSPOKEN_DOUBT_FIXTURES.seed, practiceRegion: 'US' });
    const log: EngineEvent[] = [];
    let next = 0;
    for (let tick = 0; tick <= until; tick += 1) {
      while (actions[next]?.[0] === tick) {
        engine.apply({ type: 'unspoken-doubt-response', payload: { action: actions[next]![1] }, tick } as never);
        next += 1;
      }
      log.push(...engine.step().events);
    }
    return transitionRecord(scenario.stateTransitions!, log);
  }

  it('follows the expert run to the handoff, through the room stopping', () => {
    const record = run(UNSPOKEN_DOUBT_FIXTURES.expert, 1100);
    expect(record.state).toBe('Handed off; practice ends, not care');
    expect(record.previous).toBe('The room has stopped and the doubt is the team’s to answer');
    expect(record.atTick).toBe(1011);
    expect(record.observed).toContain('Practice ends');
    expect(record.teachingConvention).toBe(true);
  });

  it('follows a silent run through the knife being asked for to the instructor stopping it', () => {
    const record = run([], UNSPOKEN_DOUBT_TAKEOVER_TICKS + 1);
    expect(record.state).toBe('Stopped by instructor takeover');
    expect(record.previous).toBe('The consultant has asked for the knife; the room has moved on');
    expect(record.atTick).toBe(UNSPOKEN_DOUBT_TAKEOVER_TICKS);
  });
});
