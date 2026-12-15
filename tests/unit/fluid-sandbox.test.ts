import { describe, expect, it } from 'vitest';
import { SCENARIOS } from '@anesthesia/scenarios';
import { AnesthesiaEngine } from '@anesthesia/engine';
import { FLUIDS } from '@anesthesia/content/fluids';
import { UNEXPECTED_INTRAOPERATIVE_HEMORRHAGE } from '@anesthesia/scenarios/unexpected-intraoperative-hemorrhage';
import { ANESTHESIA_LIMITATIONS } from '@platform/docs/limitations/anesthesia';
import { fluidStateProblem, TEACHING_INPUT_LIMITATIONS, type FluidState } from '@anesthesia/sandbox/fluid-sandbox';
import { runFluid } from '@anesthesia/sandbox/fluid-run';

const bled: FluidState = { scenarioId: 'routine-induction', bloodLossPercent: 30, crystalloidMl: 0, redCellUnits: 0, minutes: 5 };
const end = (state: FluidState) => runFluid(SCENARIOS, state).samples.at(-1)!;

describe('the fluid sandbox', () => {
  it('holds the authored baseline when nothing is changed', () => {
    const routine = SCENARIOS.find((scenario) => scenario.metadata.id === 'routine-induction')!;
    const run = runFluid(SCENARIOS, { ...bled, bloodLossPercent: 0 });
    expect(run.stopped).toBeNull();
    expect(run.samples.at(-1)!.bloodVolumeMl).toBeCloseTo(routine.patient.baseline.bloodVolumeMl, 6);
    expect(run.samples.at(-1)!.hemoglobinGPerDl).toBeCloseTo(routine.patient.baseline.hemoglobinGPerDl, 6);
    expect(run.samples.at(-1)!.meanArterialMmHg).toBeCloseTo(routine.patient.baseline.meanArterialMmHg, 0);
  });

  it('runs the engine\'s own volume step: crystalloid keeps the fraction the lessons\' stock declares', () => {
    const lost = end(bled);
    const given = end({ ...bled, crystalloidMl: 1000 });
    expect(given.bloodVolumeMl - lost.bloodVolumeMl).toBeCloseTo(1000 * FLUIDS[0]!.retainedFraction, 6);
  });

  it('isolates one variable: crystalloid lifts the pressure and dilutes the haemoglobin; red cells lift both', () => {
    const lost = end(bled);
    const crystalloid = end({ ...bled, crystalloidMl: 1000 });
    const redCells = end({ ...bled, redCellUnits: 2 });
    expect(crystalloid.meanArterialMmHg).toBeGreaterThan(lost.meanArterialMmHg);
    expect(crystalloid.hemoglobinGPerDl).toBeLessThan(lost.hemoglobinGPerDl);
    expect(redCells.meanArterialMmHg).toBeGreaterThan(lost.meanArterialMmHg);
    expect(redCells.hemoglobinGPerDl).toBeGreaterThan(lost.hemoglobinGPerDl);
    // Less volume back than the crystalloid gives would need; still more oxygen delivered.
    expect(redCells.oxygenDeliveryMlPerMin).toBeGreaterThan(crystalloid.oxygenDeliveryMlPerMin);
  });

  it('reads blood loss\'s label from the engine\'s attribution, and only when there is a loss', () => {
    expect(runFluid(SCENARIOS, bled).bloodLossTeaching).toBe(false);
    expect(runFluid(SCENARIOS, { ...bled, bloodLossPercent: 0 })).not.toHaveProperty('bloodLossTeaching');
  });

  it('names a limitation record for each teaching input, and the engine logs each as a teaching model', () => {
    for (const id of Object.values(TEACHING_INPUT_LIMITATIONS)) {
      expect(ANESTHESIA_LIMITATIONS.map((limitation) => limitation.id)).toContain(id);
    }
    const sim = new AnesthesiaEngine({ scenario: UNEXPECTED_INTRAOPERATIVE_HEMORRHAGE, seed: 20261214, practiceRegion: 'US' });
    let events = [...sim.step().events];
    for (let tick = 1; tick < 301; tick += 1) events.push(...sim.step().events);
    sim.apply({ tick: sim.tick, type: 'fluid', payload: { fluidId: 'balanced-crystalloid', volumeMl: 500 } });
    sim.apply({ tick: sim.tick, type: 'blood-bank-request', payload: {} });
    events.push(...sim.step().events);
    sim.apply({ tick: sim.tick, type: 'blood-product', payload: { productId: 'packed-red-blood-cells', units: 1 } });
    events.push(...sim.step().events, ...sim.step().events);
    events = events.filter((event) => event.category === 'fluid' || event.eventId.startsWith('blood-product-packed'));
    expect(events.map((event) => event.category).sort()).toEqual(['blood-product', 'fluid']);
    expect(events.every((event) => event.data?.teachingModel === true)).toBe(true);
  });

  it('stops at time zero when the volume would exceed the patient\'s own, because the model has no overload', () => {
    const over = runFluid(SCENARIOS, { ...bled, bloodLossPercent: 0, crystalloidMl: 250 });
    expect(over.stopped).toBe('above-own-volume');
    expect(over.samples).toHaveLength(2);
    expect(over.samples.every((sample) => sample.minutes === 0)).toBe(true);
    expect(runFluid(SCENARIOS, { ...bled, crystalloidMl: 1000 }).stopped).toBeNull();
  });

  it('refuses a value it does not offer, and red cells for a child', () => {
    expect(fluidStateProblem(SCENARIOS, { ...bled, crystalloidMl: 750 })).toMatch(/not an offered/);
    expect(fluidStateProblem(SCENARIOS, { ...bled, redCellUnits: 3 })).toMatch(/not an offered/);
    expect(fluidStateProblem(SCENARIOS, { ...bled, scenarioId: 'nobody' })).toMatch(/No lesson/);
    const child = SCENARIOS.find((scenario) => scenario.patient.ageYears < 18)!;
    expect(fluidStateProblem(SCENARIOS, { ...bled, scenarioId: child.metadata.id, redCellUnits: 1 })).toMatch(/child/);
    expect(fluidStateProblem(SCENARIOS, { ...bled, scenarioId: child.metadata.id })).toBeNull();
  });
});

describe('a fluid state as a link', () => {
  it('round-trips, carries only its inputs, and refuses what it cannot honour', async () => {
    const { fluidQuery, parseFluidQuery } = await import('@anesthesia/sandbox/fluid-sandbox');
    const state = { ...bled, crystalloidMl: 500, redCellUnits: 1 };
    expect(parseFluidQuery(SCENARIOS, fluidQuery(state))).toEqual({ state });
    expect([...new URLSearchParams(fluidQuery(state)).keys()].sort())
      .toEqual(['crystalloid', 'lesson', 'loss', 'minutes', 'redcells', 'view']);
    expect(parseFluidQuery(SCENARIOS, `${fluidQuery(state)}&transcript=x`)).toHaveProperty('problem');
    expect(parseFluidQuery(SCENARIOS, fluidQuery(state).replace('crystalloid=500', 'crystalloid=600'))).toHaveProperty('problem');
  });
});
