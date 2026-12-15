/**
 * The fluid half of the sandbox's physiology (learning/knowledge-layer → The
 * Sandbox): the shared volume capability with three inputs exposed.
 *
 * Take one anaesthesia lesson's own patient, then at time zero remove blood,
 * give crystalloid, give packed red cells, or a mix, and watch volume, pressure
 * and calculated oxygen delivery. It is the engine's own `VirtualPatient`,
 * stepped at the engine's tick with no drug on board, so the teaching point is
 * the module's: crystalloid buys back some volume and pressure but dilutes the
 * haemoglobin, so oxygen delivery recovers less than the pressure suggests;
 * red cells bring back both.
 *
 * Every amount offered is one the lessons' own stock already declares: the
 * crystalloid presets in `content/fluids.ts`, the red-cell presets in
 * `content/blood-products.ts`, and the circulation view's blood losses.
 *
 * The run itself is in `fluid-run.ts`, which the page calls through a worker.
 */
import type { PatientProfile } from '@anesthesia/physiology';
import { healthyChildRespiratoryProfile, RESPIRATORY_PROFILES } from '@anesthesia/physiology/respiratory';
import { FLUIDS } from '@anesthesia/content/fluids';
import { PACKED_RED_BLOOD_CELLS } from '@anesthesia/content/blood-products';
import type { Scenario } from '@anesthesia/scenarios/types';
import { BLOOD_LOSS_PERCENT, CIRCULATION_MINUTES, profileFor } from './circulation-sandbox';

const CRYSTALLOID = FLUIDS[0]!;
export const FLUID_BLOOD_LOSS_PERCENT = BLOOD_LOSS_PERCENT;
export const CRYSTALLOID_ML: readonly number[] = [0, ...CRYSTALLOID.presetsMl];
export const RED_CELL_UNITS: readonly number[] = [0, ...PACKED_RED_BLOOD_CELLS.presetsUnits];
export const FLUID_MINUTES = CIRCULATION_MINUTES;

export type FluidInput = 'blood-loss' | 'crystalloid' | 'red-cells';

/**
 * The limitation record each teaching-calibrated input rests on. The engine
 * logs both as `teachingModel: true` when a lesson gives them; the virtual
 * patient alone does not carry that flag, so it is named here and a test holds
 * it to the engine's log. Blood loss is read from the engine's attribution, as
 * the circulation view reads it.
 */
export const TEACHING_INPUT_LIMITATIONS: Readonly<Record<Exclude<FluidInput, 'blood-loss'>, string>> = {
  crystalloid: 'crystalloid-volume-model',
  'red-cells': 'prbc-fixed-unit-model',
};

export interface FluidState {
  /** The lesson whose authored patient baseline is used. */
  readonly scenarioId: string;
  readonly bloodLossPercent: number;
  readonly crystalloidMl: number;
  readonly redCellUnits: number;
  readonly minutes: number;
}

export interface FluidSample {
  readonly minutes: number;
  readonly bloodVolumeMl: number;
  readonly hemoglobinGPerDl: number;
  readonly meanArterialMmHg: number;
  readonly heartRateBpm: number;
  readonly oxygenDeliveryMlPerMin: number;
}

export interface FluidRun {
  /** The resting patient at time zero, then the course after the change. */
  readonly samples: readonly FluidSample[];
  /** Whether the engine marks blood loss as a teaching model; absent where there is no loss. */
  readonly bloodLossTeaching?: boolean;
  /**
   * Why nothing past time zero is drawn, or null. The model has no fluid
   * overload: its only volume term is a shortfall, so above the patient's own
   * volume the circulation answers nothing, and a flat line there would read as
   * "more fluid is harmless".
   */
  readonly stopped: 'above-own-volume' | null;
}

export const lesson = (scenarios: readonly Scenario[], id: string) => scenarios.find((scenario) => scenario.metadata.id === id);

export function fluidStateProblem(scenarios: readonly Scenario[], state: FluidState): string | null {
  const scenario = lesson(scenarios, state.scenarioId);
  if (!scenario) return `No lesson "${state.scenarioId}".`;
  if (!FLUID_BLOOD_LOSS_PERCENT.includes(state.bloodLossPercent)) return `${String(state.bloodLossPercent)}% is not an offered blood loss.`;
  if (!CRYSTALLOID_ML.includes(state.crystalloidMl)) return `${String(state.crystalloidMl)} mL is not an offered crystalloid volume.`;
  if (!RED_CELL_UNITS.includes(state.redCellUnits)) return `${String(state.redCellUnits)} is not an offered number of red-cell units.`;
  // The engine stocks red cells for adults only; the sandbox offers nothing a lesson would refuse.
  if (state.redCellUnits > 0 && scenario.patient.ageYears < 18) return 'No lesson gives a child packed red cells.';
  if (!FLUID_MINUTES.includes(state.minutes)) return `${String(state.minutes)} minutes is not an offered duration.`;
  return null;
}

/** The patient the engine builds from a lesson, field for field as `AnesthesiaEngine` builds it. */
export function patientProfileFor(scenario: Scenario): PatientProfile {
  const p = scenario.patient;
  return {
    hemodynamics: profileFor(scenario),
    respiratory: p.respiratory.profile === 'healthy-child'
      ? healthyChildRespiratoryProfile(p.ageYears, p.weightKg)
      : RESPIRATORY_PROFILES[p.respiratory.profile],
    airway: { difficulty: p.airway.difficulty, difficultMaskVentilation: p.airway.difficultMaskVentilation },
    coreTemperatureC: p.baseline.coreTemperatureC,
    ageYears: p.ageYears,
    initialCoagulationFactorFraction: p.baseline.coagulationFactorFraction,
    initialFibrinogenGPerL: p.baseline.fibrinogenGPerL,
  };
}

const FLUID_KEYS = ['view', 'lesson', 'loss', 'crystalloid', 'redcells', 'minutes'] as const;

/** The URL query for a fluid state: `view=fluid` and the inputs, nothing else. */
export function fluidQuery(state: FluidState): string {
  return new URLSearchParams({
    view: 'fluid', lesson: state.scenarioId, loss: String(state.bloodLossPercent),
    crystalloid: String(state.crystalloidMl), redcells: String(state.redCellUnits), minutes: String(state.minutes),
  }).toString();
}

/** Read a fluid state strictly: refuse rather than correct. */
export function parseFluidQuery(
  scenarios: readonly Scenario[], query: string,
): { readonly state: FluidState } | { readonly problem: string } {
  const params = new URLSearchParams(query);
  const unknown = [...params.keys()].find((key) => !(FLUID_KEYS as readonly string[]).includes(key));
  if (unknown !== undefined) return { problem: `The link carries "${unknown}", which the sandbox does not read.` };
  const number = (text: string | null) => (text !== null && /^\d+(\.\d+)?$/.test(text) ? Number(text) : Number.NaN);
  const state: FluidState = {
    scenarioId: params.get('lesson') ?? '', bloodLossPercent: number(params.get('loss')),
    crystalloidMl: number(params.get('crystalloid')), redCellUnits: number(params.get('redcells')),
    minutes: number(params.get('minutes')),
  };
  const problem = fluidStateProblem(scenarios, state);
  return problem ? { problem } : { state };
}
