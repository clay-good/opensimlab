/**
 * The Why panel for state-transition lessons (knowledge-layer → the Why panel across fidelity
 * classes). A lesson that declares a transition table must say, for every state it can be in,
 * what moved it there and on whose authority: a source locator, or a plain teaching-convention
 * label. Surgery and trauma's ten lessons are the pilot.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { EngineEvent } from '@platform/kernel/protocol';
import type { Scenario, ScenarioStateTransitions } from '@anesthesia/scenarios/types';
import { validateScenario } from '@anesthesia/scenarios/schema';
import { AnesthesiaEngine } from '@anesthesia/engine';
import { transitionRecord } from '@anesthesia/ui/transition-record';
import { SURGERY_TRAUMA_SCENARIOS } from '../../src/modules/surgery-trauma/scenarios';
import { UNSPOKEN_DOUBT_FIXTURES } from '../../src/modules/surgery-trauma/unspoken-doubt-fixtures';
import { UNSPOKEN_DOUBT_TAKEOVER_TICKS } from '../../src/modules/surgery-trauma/unspoken-doubt';

const LESSON_FILES: Record<string, string> = {
  'deferred-step': 'deferred-step', 'known-label': 'known-label', 'negative-scan': 'negative-scan',
  'quiet-chest': 'quiet-chest', 'rising-requirement': 'rising-requirement',
  'third-attendance': 'third-attendance', 'transient-response': 'transient-response',
  'unfinished-survey': 'unfinished-survey', 'unowned-delay': 'unowned-delay',
  'unspoken-doubt': 'unspoken-doubt',
};

function lessonSource(scenario: Scenario) {
  const lesson = Object.keys(LESSON_FILES).find((prefix) => scenario.metadata.id.startsWith(`${prefix}-`))!;
  return readFileSync(`src/modules/surgery-trauma/${LESSON_FILES[lesson]}.ts`, 'utf8');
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

describe('the surgery and trauma pilot', () => {
  it('declares a table in every lesson, and every table validates', () => {
    for (const scenario of SURGERY_TRAUMA_SCENARIOS) {
      expect(scenario.stateTransitions, scenario.metadata.id).toBeDefined();
      expect(validateScenario(scenario).filter((error) => error.pointer.startsWith('/stateTransitions')),
        scenario.metadata.id).toEqual([]);
    }
  });

  // A row for an event the lesson never emits would leave the panel stuck in the state before.
  it.each(SURGERY_TRAUMA_SCENARIOS.map((scenario) => [scenario.metadata.id, scenario] as const))(
    '%s declares only events its lesson emits, and every state-changing one',
    (_, scenario) => {
      const source = lessonSource(scenario);
      const emitted = new Set([...source.matchAll(/(?:id: |emit\()'([a-z-]+)'/g)].map((match) => match[1]!));
      const declared = scenario.stateTransitions!.transitions.map((row) => row.eventId);
      for (const id of declared) expect(emitted, id).toContain(id);
      // The lesson's own state changes are its timed events, which advance() emits with an id.
      const advanceIds = [...source.slice(source.indexOf('advance(tick'), source.indexOf('apply(action'))
        .matchAll(/id: '([a-z-]+)'/g)].map((match) => match[1]!);
      expect(advanceIds.length).toBeGreaterThan(0);
      for (const id of advanceIds) expect(declared, id).toContain(id);
      expect(declared).toContain('handoff');
    });

  it('labels every authored state a teaching convention, as the lessons\' limitations say they are', () => {
    for (const scenario of SURGERY_TRAUMA_SCENARIOS) {
      const table = scenario.stateTransitions!;
      expect(table.initial.teachingConvention, scenario.metadata.id).toBe(true);
      for (const row of table.transitions) expect(row.teachingConvention, `${scenario.metadata.id}/${row.eventId}`).toBe(true);
    }
  });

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
