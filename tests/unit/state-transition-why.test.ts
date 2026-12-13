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
import { FACILITATED_SCENARIOS } from '@platform/facilitation/scenario-catalog';
import { NEONATOLOGY_SCENARIOS } from '../../src/modules/neonatology/scenarios';
import { NEONATAL_APNEA_FIXTURES } from '../../src/modules/neonatology/neonatal-apnea-fixtures';
import { EMERGENCY_MEDICINE_SCENARIOS } from '../../src/modules/emergency-medicine/scenarios';
import { PERSISTENT_VF_FIXTURES } from '../../src/modules/emergency-medicine/persistent-vf-arrest-fixtures';
import { PERSISTENT_VF_DISPATCH } from '../../src/modules/emergency-medicine/persistent-vf-arrest';
import { PEA_ARREST_FIXTURES } from '../../src/modules/emergency-medicine/pea-arrest-fixtures';
import { PEA_ARREST_DISPATCH } from '../../src/modules/emergency-medicine/pea-arrest';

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
/**
 * Lessons the shared engine runs log their steps from one `case` block each. A lesson's states are
 * the non-refusal ids its own block logs, plus ids under the same stem logged outside every other
 * lesson's block (a timed onset, say). Hemorrhagic shock and the trauma survey share the
 * `trauma-` stem, which is why the second half excludes other lessons' blocks.
 */
const ENGINE = readFileSync('src/modules/anesthesia/engine.ts', 'utf8');
const BLOCKS = (() => {
  const starts = [...ENGINE.matchAll(/\n {6}case '([a-z0-9-]+)':/g)];
  return starts.map((match, index) => ({
    name: match[1]!, start: match.index!, end: starts[index + 1]?.index ?? ENGINE.length,
  }));
})();
/** Blocks every lesson's timeline reaches, so they cannot identify one lesson. */
const SHARED_BLOCKS = new Set(['equipment-failure', 'fluid']);
/**
 * Lessons bound by timeline type rather than target, or matched by a shared block as well. Keyed
 * by module and id: critical care and emergency medicine each have a `status-epilepticus`.
 */
const BLOCK_OVERRIDES: Record<string, string> = {
  'cardiology:complete-heart-block': 'complete-heart-block-response',
  'toxicology:calcium-channel-blocker-shock': 'calcium-channel-blocker-shock-response',
  'toxicology:digoxin-rhythm-potassium': 'digoxin-rhythm-potassium-response',
  'emergency-medicine:anaphylaxis': 'emergency-anaphylaxis-response',
  'emergency-medicine:undifferentiated-shock': 'undifferentiated-shock-assessment',
  'emergency-medicine:septic-shock': 'septic-shock-assessment',
  'emergency-medicine:hemorrhagic-shock': 'hemorrhagic-shock-assessment',
  'emergency-medicine:obstructive-shock-tension-pneumothorax': 'pneumothorax-response',
  'emergency-medicine:status-epilepticus': 'status-epilepticus-response',
  'critical-care:status-epilepticus': 'critical-care-status-epilepticus-response',
};
const LOGGED = [...ENGINE.matchAll(/`([a-z0-9-]+)-\$\{this\.currentTick\}`/g)]
  .map((match) => ({ id: match[1]!, at: match.index! }))
  // A "not selected" entry is a refusal by another name: every one ends "Nothing changed."
  .filter(({ id }) => !id.endsWith('refused') && !id.includes('-not-selected'));
/**
 * The two arrest lessons run on the shared arrest actions (`chest-compressions-start`,
 * `cardiac-arrest-epinephrine`, `defibrillation`, `rosc`), logged with no lesson prefix by the
 * same code the anesthesia arrest uses, so no `case` block is theirs. They are checked below by
 * driving their reference paths through the engine instead.
 */
const SHARED_ARREST = new Set(['emergency-medicine:persistent-vf-arrest', 'emergency-medicine:pea-arrest']);
const ENGINE_DRIVEN = FACILITATED_SCENARIOS
  .filter(({ moduleRoute, scenario }) => scenario.stateTransitions && moduleRoute !== 'anesthesia'
    && !SHARED_ARREST.has(`${moduleRoute}:${scenario.metadata.id}`)
    && !DECLARING.some(([module, declaring]) => module === moduleRoute && declaring === scenario));
const MODULE_OF = new Map(ENGINE_DRIVEN.map(({ moduleRoute, scenario }) => [scenario, moduleRoute]));

function blockFor(scenario: Scenario) {
  const override = BLOCK_OVERRIDES[`${MODULE_OF.get(scenario)}:${scenario.metadata.id}`];
  if (override) return BLOCKS.filter((block) => block.name === override);
  const targets = new Set(scenario.timeline.map((event) => event.target).filter(Boolean));
  return BLOCKS.filter((block) => {
    if (SHARED_BLOCKS.has(block.name)) return false;
    const text = ENGINE.slice(block.start, block.end);
    return text.includes(`metadata.id === '${scenario.metadata.id}'`)
      || [...text.matchAll(/event\.target === '([a-z0-9-]+)'/g)].some((match) => targets.has(match[1]!));
  });
}

function commonStem(ids: readonly string[]) {
  const parts = ids.map((id) => id.split('-'));
  const stem: string[] = [];
  for (let index = 0; parts.every((part) => index < part.length); index += 1) {
    const token = parts[0]![index]!;
    if (!parts.every((part) => part[index] === token)) break;
    stem.push(token);
  }
  return stem.join('-');
}

function expectedEvents(scenario: Scenario) {
  const [block] = blockFor(scenario);
  const inside = (at: number, of: { start: number; end: number }) => at >= of.start && at < of.end;
  const own = [...new Set(LOGGED.filter(({ at }) => inside(at, block!)).map(({ id }) => id))];
  const stem = commonStem(own);
  const others = ENGINE_DRIVEN.filter((other) => other.scenario !== scenario)
    .flatMap((other) => blockFor(other.scenario));
  const extra = stem ? LOGGED.filter(({ id, at }) => id.startsWith(`${stem}-`)
    && !others.some((other) => inside(at, other))).map(({ id }) => id) : [];
  return { stem, events: [...new Set([...own, ...extra])].sort() };
}

describe('the whole catalogue', () => {
  it('declares a table for every state-transition lesson', () => {
    const missing = FACILITATED_SCENARIOS
      .filter(({ moduleRoute, scenario }) => moduleRoute !== 'anesthesia' && !scenario.stateTransitions)
      .map(({ moduleRoute, scenario }) => `${moduleRoute}:${scenario.metadata.id}`);
    expect(missing).toEqual([]);
  });
});

/**
 * Each arrest lesson's three reference paths, through the real engine. Every non-refusal id the
 * run logs that is not narration must be a row, every row must be reached by some path, and the
 * record must follow the run, with a refused `bad-defibrillation` moving nothing.
 */
describe('the two shared-arrest lessons', () => {
  const cases = [
    { fixtures: PERSISTENT_VF_FIXTURES, dispatch: PERSISTENT_VF_DISPATCH as Record<string, object>,
      expert: { state: 'Organized rhythm, modeled return of circulation', previous: 'Shock delivered' } },
    { fixtures: PEA_ARREST_FIXTURES, dispatch: PEA_ARREST_DISPATCH as Record<string, object>,
      expert: { state: 'Arrest epinephrine given', previous: 'Compressions running' } },
  ];
  const run = (scenario: Scenario, seed: number, dispatch: Record<string, object>, path: readonly (readonly [number, string])[]) => {
    const engine = new AnesthesiaEngine({ scenario, seed, practiceRegion: 'US' });
    const log: EngineEvent[] = [];
    let next = 0;
    for (let tick = 0; tick <= 40; tick += 1) {
      while (path[next]?.[0] === tick) {
        engine.apply({ ...dispatch[path[next]![1]]!, tick } as never);
        next += 1;
      }
      log.push(...engine.step().events);
    }
    return log;
  };

  it.each(cases)('$fixtures.scenarioId names every step its reference paths reach, and only those', ({ fixtures, dispatch, expert }) => {
    const scenario = EMERGENCY_MEDICINE_SCENARIOS.find((entry) => entry.metadata.id === fixtures.scenarioId)!;
    expect(validateScenario(scenario).filter((error) => error.pointer.startsWith('/stateTransitions'))).toEqual([]);
    const declared = scenario.stateTransitions!.transitions.map((row) => row.eventId);
    const reached = new Set<string>();
    for (const path of [fixtures.expert, fixtures.commonError, fixtures.recovery] as const) {
      const log = run(scenario, fixtures.seed, dispatch, path as never);
      for (const entry of log) {
        const id = entry.eventId.replace(/-\d+$/, '');
        if (id.startsWith('bad-') || entry.category === 'scenario' || entry.category === 'narrative') continue;
        if (declared.includes(id)) reached.add(id);
        else if (['resuscitation', 'rhythm', 'drug'].includes(entry.category)) throw new Error(`${scenario.metadata.id} logs ${id} with no row`);
      }
    }
    // A pause in compressions is a real step no reference path takes.
    expect([...reached].sort()).toEqual(declared.filter((id) => id !== 'chest-compressions-stop').sort());

    const record = transitionRecord(scenario.stateTransitions!, run(scenario, fixtures.seed, dispatch, fixtures.expert as never), scenario.metadata.objectives);
    expect({ state: record.state, previous: record.previous }).toEqual(expert);
  });

  it('lets a refused shock change nothing, though its id ends like the accepted one', () => {
    const scenario = EMERGENCY_MEDICINE_SCENARIOS.find((entry) => entry.metadata.id === 'persistent-vf-arrest')!;
    const table = scenario.stateTransitions!;
    const log: EngineEvent[] = [
      { tick: 5, severity: 'info', category: 'resuscitation', message: 'Started.', eventId: 'chest-compressions-start-5' },
      { tick: 9, severity: 'warning', category: 'resuscitation', message: 'No shock was delivered.', eventId: 'bad-defibrillation-9' },
    ];
    expect(transitionRecord(table, log).state).toBe('Compressions running');
  });
});

describe('engine-driven lessons', () => {
  it('finds one engine block for every engine-run lesson with a table', () => {
    expect(ENGINE_DRIVEN.length).toBeGreaterThan(100);
    for (const { scenario } of ENGINE_DRIVEN) {
      expect([scenario.metadata.id, blockFor(scenario).map((block) => block.name)])
        .toEqual([scenario.metadata.id, [expect.any(String)]]);
    }
  });

  it.each(ENGINE_DRIVEN.map(({ moduleRoute, scenario }) => [`${moduleRoute}:${scenario.metadata.id}`, scenario] as const))(
    '%s declares every step the engine logs for it, and nothing else', (_, scenario) => {
      expect(validateScenario(scenario).filter((error) => error.pointer.startsWith('/stateTransitions'))).toEqual([]);
      const { stem, events } = expectedEvents(scenario);
      expect(events.length).toBeGreaterThan(0);
      // A row names the whole logged id, or (af-rvr, written first) the part after the stem.
      const declared = scenario.stateTransitions!.transitions
        .map((row) => (events.includes(row.eventId) ? row.eventId : `${stem}-${row.eventId}`));
      expect(declared.sort()).toEqual(events);
    });

  it('follows the neonatal apnea expert run, showing the objective as what moved it', () => {
    const scenario = NEONATOLOGY_SCENARIOS.find((entry) => entry.metadata.id === NEONATAL_APNEA_FIXTURES.scenarioId)!;
    const engine = new AnesthesiaEngine({ scenario, seed: NEONATAL_APNEA_FIXTURES.seed, practiceRegion: 'US' });
    const log: EngineEvent[] = [...engine.step().events];
    for (const [, action] of NEONATAL_APNEA_FIXTURES.expert) {
      engine.apply({ tick: engine.tick, type: 'neonatal-apnea-response', payload: { action } } as never);
      log.push(...engine.step().events);
    }
    const record = transitionRecord(scenario.stateTransitions!, log, scenario.metadata.objectives);
    expect(record.state).toBe('Active risk handoff recorded');
    expect(record.previous).toBe('Ninety-second report reviewed');
    expect(record.trigger).toBe(scenario.metadata.objectives.at(-1)!.statement);
    expect(record.teachingConvention).toBe(true);
  });

  it('follows the af-rvr expert run through the real engine to its last step', () => {
    const scenario = CARDIOLOGY_SCENARIOS.find((entry) => entry.metadata.id === AF_RVR_FIXTURES.scenarioId)!;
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
