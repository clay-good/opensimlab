import { describe, expect, it } from 'vitest';
import { isRecognitionObjective, validateScenario } from '@anesthesia/scenarios/schema';
import { ROUTINE_INDUCTION } from '@anesthesia/scenarios/routine-induction';
import type { Scenario, ScenarioRapidCycle } from '@anesthesia/scenarios/types';
import { isTheStep, offeredRapidCycle, rapidCycleStatus, resolveRapidCycle } from '@anesthesia/catalog/rapid-cycle';

const objective = ROUTINE_INDUCTION.metadata.objectives.find((entry) => !isRecognitionObjective(entry.id))!;
const point = (overrides: Partial<ScenarioRapidCycle> = {}): ScenarioRapidCycle => ({
  id: 'ventilate-in-time', objectiveId: objective.id, atTick: 3000, windowTicks: 300, actionType: 'ventilator',
  directive: 'Start ventilation before the saturation falls, not after.',
  sourceLocator: 'Scenario source 1, airway management section', cycleCap: 4, ...overrides,
});
const withPoints = (rapidCycle: readonly ScenarioRapidCycle[]): Scenario => ({ ...ROUTINE_INDUCTION, rapidCycle });
const rules = (candidate: ScenarioRapidCycle) => validateScenario(withPoints([candidate])).map((error) => error.rule);

describe('rapid-cycle decision points', () => {
  it('accepts a timed protocol objective with a directive, a source, and a cap of 3 to 6', () => {
    expect(validateScenario(withPoints([point()]))).toEqual([]);
    expect(validateScenario(withPoints([point({ cycleCap: 3 }), point({ id: 'second', cycleCap: 6 })]))).toEqual([]);
  });

  it('refuses a recognition objective, because telling a learner what to notice is cue leakage', () => {
    const recognition = { id: 'recognize-the-falling-saturation', statement: 'Recognize the falling saturation early.', measure: 'The fall was named before the alarm.' };
    const scenario: Scenario = { ...ROUTINE_INDUCTION,
      metadata: { ...ROUTINE_INDUCTION.metadata, objectives: [...ROUTINE_INDUCTION.metadata.objectives, recognition] },
      debrief: { rubric: [...ROUTINE_INDUCTION.debrief.rubric, { id: 'r', objectiveId: recognition.id, question: 'What did you notice first?' }] },
      rapidCycle: [point({ objectiveId: recognition.id })] };
    expect(validateScenario(scenario).map((error) => error.rule)).toContain('recognition');
  });

  it.each([
    ['an undeclared objective', point({ objectiveId: 'not-an-objective' }), 'reference'],
    ['a directive over 160 characters', point({ directive: `Do ${'x'.repeat(160)}.` }), 'maxLength'],
    ['a cap below 3', point({ cycleCap: 2 }), 'minimum'],
    ['a cap above 6', point({ cycleCap: 7 }), 'maximum'],
    ['a tick no scheduled event reaches', point({ atTick: 2999 }), 'scheduled'],
    ['an empty payload matcher', point({ actionPayload: {} }), 'minProperties'],
    ['a payload matcher against an object', point({
      actionPayload: { action: { nested: true } } as unknown as Record<string, string>,
    }), 'type'],
    ['an empty threshold', point({ actionAtLeast: {} }), 'minProperties'],
    ['a threshold that is not a number', point({
      actionAtLeast: { fio2: '0.95' } as unknown as Record<string, number>,
    }), 'type'],
    ['a field matched exactly and as a minimum', point({
      actionPayload: { fio2: 1 }, actionAtLeast: { fio2: 0.95 },
    }), 'conflict'],
    ['an empty total', point({ windowSumAtLeast: {} }), 'minProperties'],
    ['an empty ceiling', point({ actionAtMost: {} }), 'minProperties'],
    ['a floor above its ceiling', point({ actionAtLeast: { volumeMl: 600 }, actionAtMost: { volumeMl: 500 } }), 'range'],
    ['a further step with a non-number bound', point({
      alsoRequires: [{ actionType: 'ephedrine', actionAtMost: { doseMg: '12' } as unknown as Record<string, number> }],
    }), 'type'],
    ['settings in effect declared false', point({
      cumulativeSettings: false as unknown as true,
    }), 'type'],
    ['settings in effect read as a total', point({
      cumulativeSettings: true, windowSumAtLeast: { volumeMl: 1000 },
    }), 'conflict'],
    ['a total that is not positive', point({ windowSumAtLeast: { volumeMl: 0 } }), 'type'],
    ['a field matched exactly and as a total', point({
      actionPayload: { volumeMl: 500 }, windowSumAtLeast: { volumeMl: 1000 },
    }), 'conflict'],
  ])('refuses %s', (_, candidate, rule) => {
    expect(rules(candidate)).toContain(rule);
  });

  it('accepts a payload matcher of plain values, for a type that serves more than one step', () => {
    expect(validateScenario(withPoints([point({
      actionPayload: { action: 'level-zero', units: 2, confirmed: true },
    })]))).toEqual([]);
  });

  it('lands a threshold at or above its minimum, and only a number does', () => {
    const threshold = point({ actionPayload: { delivering: true }, actionAtLeast: { fio2: 0.95 } });
    expect(validateScenario(withPoints([threshold]))).toEqual([]);
    const ventilate = (fio2: unknown, delivering = true) =>
      ({ type: 'ventilator', payload: { delivering, fio2 } });
    expect(isTheStep(threshold, ventilate(1))).toBe(true);
    expect(isTheStep(threshold, ventilate(0.95))).toBe(true);
    expect(isTheStep(threshold, ventilate(0.9))).toBe(false);
    expect(isTheStep(threshold, ventilate('1'))).toBe(false);
    expect(isTheStep(threshold, ventilate(1, false))).toBe(false);
    expect(isTheStep(threshold, { type: 'oxygen', payload: { fio2: 1, delivering: true } })).toBe(false);
  });

  it('reads settings in effect when they arrive in separate actions', () => {
    const settings = point({ actionPayload: { delivering: true }, actionAtLeast: { fio2: 0.95 },
      cumulativeSettings: true });
    expect(validateScenario(withPoints([settings]))).toEqual([]);
    const vent = (tick: number, payload: Record<string, unknown>) => ({ tick, type: 'ventilator', payload });
    const closes = settings.atTick + settings.windowTicks;
    // Delivery first, oxygen second: the objective is met, so the cycle lands.
    expect(rapidCycleStatus(settings, [vent(3010, { delivering: true }), vent(3100, { fio2: 1 })], closes + 1))
      .toBe('landed');
    // Without the flag, neither action alone is the step.
    const { cumulativeSettings: _, ...perAction } = settings;
    expect(rapidCycleStatus(perAction, [vent(3010, { delivering: true }), vent(3100, { fio2: 1 })], closes + 1))
      .toBe('missed');
    // A later action that turns delivery off before the oxygen arrives leaves it incomplete.
    expect(rapidCycleStatus(settings,
      [vent(3010, { delivering: true }), vent(3050, { delivering: false }), vent(3100, { fio2: 1 })], closes + 1))
      .toBe('missed');
    // Only settings made inside the window count.
    expect(rapidCycleStatus(settings, [vent(2990, { delivering: true }), vent(3100, { fio2: 1 })], closes + 1))
      .toBe('missed');
  });

  it('lands two actions only when both land inside the window, each in its range', () => {
    const both = point({ actionType: 'fluid', actionAtLeast: { volumeMl: 250 }, actionAtMost: { volumeMl: 500 },
      alsoRequires: [{ actionType: 'ephedrine', actionPayload: { route: 'iv' } }] });
    expect(validateScenario(withPoints([both]))).toEqual([]);
    const fluid = (tick: number, volumeMl: number) => ({ tick, type: 'fluid', payload: { volumeMl } });
    const ephedrine = (tick: number, route = 'iv') => ({ tick, type: 'ephedrine', payload: { doseMg: 12, route } });
    const closes = both.atTick + both.windowTicks;
    expect(rapidCycleStatus(both, [fluid(3010, 500), ephedrine(3100)], closes + 1)).toBe('landed');
    // Either half alone does not close it, and the window stays open while one is pending.
    expect(rapidCycleStatus(both, [fluid(3010, 500)], 3050)).toBe('waiting');
    expect(rapidCycleStatus(both, [fluid(3010, 500)], closes + 1)).toBe('missed');
    expect(rapidCycleStatus(both, [ephedrine(3100)], closes + 1)).toBe('missed');
    // Outside the range, by the wrong route, or after the window, it is not the step.
    expect(rapidCycleStatus(both, [fluid(3010, 1000), ephedrine(3100)], closes + 1)).toBe('missed');
    expect(rapidCycleStatus(both, [fluid(3010, 200), ephedrine(3100)], closes + 1)).toBe('missed');
    expect(rapidCycleStatus(both, [fluid(3010, 500), ephedrine(3100, 'im')], closes + 1)).toBe('missed');
    expect(rapidCycleStatus(both, [fluid(3010, 500), ephedrine(closes + 1)], closes + 2)).toBe('missed');
  });

  it('anchors a point to the learner\'s own run, and offers nothing it cannot place', () => {
    const anchored = point({ when: 'muscleRigidityFraction > 0.01', atTick: 1, windowTicks: 899 });
    // A timeline tick no longer applies, so this validates though no event is at tick 1.
    expect(validateScenario(withPoints([anchored]))).toEqual([]);
    expect(rules(point({ when: 'muscleRigidityFraction >' }))).toContain('predicate');
    const sample = (tick: number, rigidity: number) => ({ tick, state: { muscleRigidityFraction: rigidity } });
    const run = [sample(0, 0), sample(2390, 0), sample(2400, 0.02), sample(2410, 0.05)];
    expect(resolveRapidCycle(anchored, run)).toMatchObject({ atTick: 2401, windowTicks: 899 });
    expect(resolveRapidCycle(anchored, run)).not.toHaveProperty('when');
    // Never reached: no moment to restore, so nothing is offered.
    expect(resolveRapidCycle(anchored, [sample(0, 0), sample(5000, 0)])).toBeUndefined();
    // The onset was trimmed from a bounded history: refuse rather than restore the wrong moment.
    expect(resolveRapidCycle(anchored, [sample(9000, 0.4), sample(9010, 0.4)])).toBeUndefined();
    // A timeline-anchored point passes through as it is.
    const fixed = point();
    expect(resolveRapidCycle(fixed, [])).toBe(fixed);
    // The offer resolves too, and skips a point it cannot place.
    const unmet = new Set([objective.id]);
    expect(offeredRapidCycle([anchored], unmet, 'guided', run)).toMatchObject({ atTick: 2401 });
    expect(offeredRapidCycle([anchored], unmet, 'guided', [])).toBeUndefined();
  });

  it('lands a total only when the matching actions inside the window reach it', () => {
    const total = point({ actionType: 'fluid', actionPayload: { fluidId: 'balanced-crystalloid' },
      windowSumAtLeast: { volumeMl: 1000 } });
    expect(validateScenario(withPoints([total]))).toEqual([]);
    const fluid = (tick: number, volumeMl: number, fluidId = 'balanced-crystalloid') =>
      ({ tick, type: 'fluid', payload: { fluidId, volumeMl } });
    const closes = total.atTick + total.windowTicks;
    // Two halves inside the window are the litre the objective asks for.
    expect(rapidCycleStatus(total, [fluid(3010, 500), fluid(3100, 500)], closes + 1)).toBe('landed');
    expect(rapidCycleStatus(total, [fluid(3010, 1000)], closes + 1)).toBe('landed');
    // Half a litre is still waiting while the window is open, and missed once it closes.
    expect(rapidCycleStatus(total, [fluid(3010, 500)], 3050)).toBe('waiting');
    expect(rapidCycleStatus(total, [fluid(3010, 500)], closes + 1)).toBe('missed');
    // Volume before the window, after it, or of another fluid does not count toward it.
    expect(rapidCycleStatus(total, [fluid(2990, 500), fluid(3010, 500)], closes + 1)).toBe('missed');
    expect(rapidCycleStatus(total, [fluid(3010, 500), fluid(closes + 1, 500)], closes + 2)).toBe('missed');
    expect(rapidCycleStatus(total, [fluid(3010, 500), fluid(3100, 500, 'saline')], closes + 1)).toBe('missed');
  });

  it('allows the one offset a tick-0 event needs, because tick 0 cannot be restored', () => {
    const atZero: Scenario = { ...ROUTINE_INDUCTION,
      timeline: ROUTINE_INDUCTION.timeline.map((event, index) => index === 0 ? { ...event, atTick: 0 } : event),
      rapidCycle: [point({ atTick: 1 })] };
    expect(validateScenario(atZero)).toEqual([]);
    expect(rules(point({ atTick: 2 }))).toContain('scheduled');
  });

  it('names recognition objectives by their verb', () => {
    expect(isRecognitionObjective('recognize-post-repositioning-ventilation-change')).toBe(true);
    expect(isRecognitionObjective('recognise-the-pattern')).toBe(true);
    expect(isRecognitionObjective('early-recognition-of-shock')).toBe(true);
    expect(isRecognitionObjective('defibrillate-without-delay')).toBe(false);
  });
});
