/**
 * The fluid view's run (see `fluid-sandbox.ts`): one lesson's patient, the
 * engine's own `VirtualPatient`, and the change applied at time zero.
 *
 * The page runs this in `fluid.worker.ts`, never on its own thread. The cockpit
 * already imports the physiology module (for its field table, and through the
 * engine's constants), so any page-side import of the virtual patient, even a
 * lazy one, made the bundler keep it in a chunk every lesson downloads: about
 * 5 KB that no lesson uses. A worker is bundled on its own, as the solver is.
 */
import {
  VirtualPatient, type PatientProfile, type ScenarioDrive, type VentilatorSettings,
} from '@anesthesia/physiology';
import { oxygenDeliveryMlPerMin } from '@anesthesia/physiology/oxygen-delivery';
import { PACKED_RED_BLOOD_CELLS } from '@anesthesia/content/blood-products';
import type { Scenario } from '@anesthesia/scenarios/types';
import { createRng } from '@platform/kernel/rng';
import {
  fluidStateProblem, lesson, patientProfileFor, type FluidRun, type FluidSample, type FluidState,
} from './fluid-sandbox';

const TICKS_PER_MINUTE = 600;
const SAMPLE_EVERY_TICKS = 20; // 2 s

// Awake, breathing room air, no drug: nothing acts on the patient but the inputs.
const NO_DRUGS = { propofolCe: 0, remifentanilCe: 0, vasopressorEffect: 0 };
const BREATHING: VentilatorSettings = {
  mode: 'manual', tidalVolumeMl: 0, respiratoryRateBpm: 0, fio2: 0.21,
  freshGasFlowLPerMin: 1, peep: 0, delivering: false, sevofluranePercent: 0,
};
const QUIET: ScenarioDrive = { surgicalStimulus: 0, obstructionFraction: 0, bloodLossMl: 0, crystalloidMl: 0 };

/** Run a checked state on a patient already built from its lesson. */
export function runFluidOnProfile(profile: PatientProfile, state: FluidState): FluidRun {
  // The patient draws no random number on this path; the seed only satisfies the constructor.
  const patient = new VirtualPatient(profile, createRng(1, 'sandbox'));
  const sample = (minutes: number, s: ReturnType<VirtualPatient['snapshot']>): FluidSample => ({
    minutes, bloodVolumeMl: s.bloodVolumeMl, hemoglobinGPerDl: s.hemoglobinGPerDl, meanArterialMmHg: s.meanArterialMmHg,
    heartRateBpm: s.heartRateBpm, oxygenDeliveryMlPerMin: oxygenDeliveryMlPerMin(s),
  });
  // Settle the resting patient for a tick, so time zero carries real gas values.
  const samples: FluidSample[] = [sample(0, patient.tick(NO_DRUGS, BREATHING, QUIET).state)];
  // Everything happens at time zero, all at once, through the engine's own volume step.
  const first = patient.tick(NO_DRUGS, BREATHING, {
    ...QUIET,
    bloodLossMl: profile.hemodynamics.bloodVolumeMl * state.bloodLossPercent / 100,
    crystalloidMl: state.crystalloidMl,
    packedRedCellVolumeMl: state.redCellUnits * PACKED_RED_BLOOD_CELLS.volumeMlPerUnit,
    packedRedCellHemoglobinG: state.redCellUnits * PACKED_RED_BLOOD_CELLS.hemoglobinGPerUnit,
  });
  const term = first.attribution.flatMap((entry) => entry.terms).find((candidate) => candidate.termId === 'hypovolemia');
  const teaching = term === undefined ? {} : { bloodLossTeaching: term.teachingModel };
  if (first.state.bloodVolumeMl > profile.hemodynamics.bloodVolumeMl + 1e-6) {
    return { samples: [...samples, sample(0, first.state)], ...teaching, stopped: 'above-own-volume' };
  }
  const step = 1 / TICKS_PER_MINUTE;
  for (let tick = 2; tick <= state.minutes * TICKS_PER_MINUTE; tick += 1) {
    const { state: now } = patient.tick(NO_DRUGS, BREATHING, QUIET);
    if (tick % SAMPLE_EVERY_TICKS === 0) samples.push(sample(tick * step, now));
  }
  return { samples, ...teaching, stopped: null };
}

/** Check the state against the lessons, build the patient, and run it. */
export function runFluid(scenarios: readonly Scenario[], state: FluidState): FluidRun {
  const problem = fluidStateProblem(scenarios, state);
  if (problem) throw new Error(problem);
  return runFluidOnProfile(patientProfileFor(lesson(scenarios, state.scenarioId)!), state);
}
