/**
 * TypeScript types mirroring the scenario JSON Schema.
 *
 * The schema in `schema.ts` is the authority for a hand-authored file; these
 * types are the authority for source that consumes one. A scenario file is
 * validated against the schema at load time, so the cast to these types is safe.
 */

import type { EventType } from './event-types';
import type { ContentMaturity } from '@platform/catalog/maturity';

export interface ScenarioObjective {
  readonly id: string;
  readonly statement: string;
  readonly measure: string;
}

export interface ClinicalReviewRecord {
  readonly reviewer: string;
  readonly credential: string;
  readonly institution?: string;
  readonly competingInterests?: string;
  readonly reviewedOn: string;
  readonly reviewBy: string;
  readonly contentVersion: string;
  readonly sources: readonly string[];
}

export interface ScenarioMetadata {
  readonly id: string;
  readonly version: string;
  readonly maturity: ContentMaturity;
  readonly title: string;
  readonly author: string;
  readonly license: string;
  readonly estimatedMinutes: number;
  readonly difficulty: 'introductory' | 'intermediate' | 'advanced';
  readonly objectives: readonly ScenarioObjective[];
  readonly clinicalReview: ClinicalReviewRecord;
  readonly limitations?: readonly string[];
  /**
   * What a learner may want to decline before starting, in one sentence.
   *
   * Present only on a lesson whose course would distress someone who did not
   * expect it - a death, a child's arrest, a pregnancy loss. It names the
   * nature of the outcome and not the lesson: it is shown before start, and a
   * blind draw shows it while still withholding the title, the module and the
   * objectives (learning/deliberate-practice). A learner who declines has then
   * learned only that something distressing happens, which is the point.
   *
   * Absent is not an assurance. Only the lessons whose own modelled course is
   * an arrest, a death, or the resuscitation of a newborn or a child have been
   * surveyed; the rest carry no note because nobody has read them for this
   * purpose. `npm run gate` reports how many lessons carry one, the facilitator
   * guide says the same thing in as many words, and
   * `tests/unit/content-note.test.ts` pins the surveyed set by name.
   */
  readonly contentNote?: string;
}

export interface PatientBaseline {
  readonly heartRateBpm: number;
  readonly meanArterialMmHg: number;
  readonly strokeVolumeMl: number;
  readonly hemoglobinGPerDl: number;
  readonly bloodVolumeMl: number;
  readonly coreTemperatureC: number;
  readonly arterialStiffness: number;
  readonly baroreflexGain: number;
  readonly fixedStrokeVolume: boolean;
  /** Optional normalized starting factor concentration; 1 is the usual default. */
  readonly coagulationFactorFraction?: number;
  /** Optional starting fibrinogen concentration; 3 g/L is the usual default. */
  readonly fibrinogenGPerL?: number;
}

export interface ScenarioPatient {
  readonly ageYears: number;
  readonly sex: 'male' | 'female';
  readonly heightCm: number;
  readonly weightKg: number;
  readonly asaClass: number;
  readonly diagnosis: string;
  readonly procedure: string;
  readonly comorbidities?: readonly string[];
  readonly medications?: readonly string[];
  readonly allergies?: readonly string[];
  readonly fasting?: string;
  readonly baseline: PatientBaseline;
  readonly airway: {
    readonly difficulty: number;
    readonly difficultMaskVentilation: boolean;
    readonly assessment?: string;
  };
  readonly respiratory: { readonly profile: 'healthy' | 'moderately-ill' | 'obese' | 'healthy-child' | 'term-pregnancy' };
}

export interface ScenarioEquipment {
  readonly monitoring: readonly string[];
  readonly airwayDevice?: 'facemask' | 'tracheal-tube';
  /** Optional four-twitch quantitative ratio for a static residual-blockade vignette. */
  readonly startingTrainOfFourRatio?: number;
  readonly ventilator: {
    readonly mode: 'volume-control' | 'pressure-control' | 'manual';
    readonly fio2: number;
    readonly tidalVolumeMl: number;
    readonly respiratoryRateBpm: number;
    readonly freshGasFlowLPerMin?: number;
    readonly sevofluranePercent?: number;
    readonly delivering: boolean;
  };
}

export interface FormularyPreset {
  readonly label: string;
  readonly amount: number;
  readonly unit: string;
}

export interface FormularyEntry {
  readonly drugId: string;
  readonly modelId?: string;
  /** Which cockpit trays may administer this drug. Omitted means both. */
  readonly deliveryModes?: readonly ('bolus' | 'infusion')[];
  readonly concentration: number;
  readonly concentrationUnit: string;
  readonly syringeVolumeMl: number;
  readonly typicalDose: number;
  readonly presets: readonly FormularyPreset[];
}

export interface TimelineEvent {
  readonly id: string;
  readonly type: EventType;
  readonly atTick?: number;
  readonly when?: string;
  readonly repeatable?: boolean;
  readonly value?: number;
  readonly durationTicks?: number;
  /**
   * What the event acts on, for the types that need naming rather than sizing:
   * the rhythm for `rhythm-change`, the artifact for `artifact`, and which piece
   * of equipment failed for `equipment-failure`.
   */
  readonly target?: string;
  readonly message?: string;
  readonly severity?: 'info' | 'advisory' | 'warning' | 'critical' | 'artifact';
}

export interface RubricItem {
  readonly id: string;
  readonly objectiveId: string;
  readonly question: string;
  readonly concept?: string;
}

export interface ScenarioReplayPoint {
  readonly id: string;
  readonly label: string;
  readonly objectiveId: string;
  readonly atTick: number;
  readonly reason: string;
}

/**
 * A facilitator's pause (facilitator-toolkit → pause points). Inert unless
 * classroom mode is on; then it pauses the clock once and asks the room a
 * question, pointing at one region of the screen.
 */
export interface ScenarioPausePoint {
  readonly id: string;
  /** Exactly one of `atTick` or `when`, as for a timeline event. */
  readonly atTick?: number;
  readonly when?: string;
  /** At most 200 characters. A question for the room, not an instruction. */
  readonly question: string;
  readonly region: 'monitor' | 'analysis' | 'actions';
}

/** The checked-in reference transcripts a bookmark can name. */
export type BookmarkTranscript = 'expert' | 'common-error' | 'recovery';

/**
 * A facilitator's bookmark (facilitator-toolkit → bookmarks). A named moment on
 * one of the lesson's own reference transcripts, so an instructor can open the
 * room at that state rather than describe it. Jumping replays that transcript's
 * actions before `atTick` and hands over there, paused.
 */
export interface ScenarioBookmark {
  readonly id: string;
  /** At most 80 characters. What the room will be looking at, for the instructor. */
  readonly label: string;
  readonly atTick: number;
  readonly transcript: BookmarkTranscript;
}

/**
 * A further action a rapid-cycle point needs inside the same window, for an
 * objective that measures two actions at once: "a 250–500 mL crystalloid bolus
 * and a listed ephedrine bolus within 60 seconds". Its matchers mean what the
 * point's own do.
 */
export interface ScenarioRapidCycleStep {
  readonly actionType: string;
  readonly actionPayload?: Readonly<Record<string, string | number | boolean>>;
  readonly actionAtLeast?: Readonly<Record<string, number>>;
  readonly actionAtMost?: Readonly<Record<string, number>>;
}

/**
 * A rapid-cycle decision point (deliberate-practice-loop → rapid-cycle
 * rehearsal). Declared, never inferred, and only for a timed protocol step:
 * telling a learner what to notice is the cue leakage the hazard analysis
 * forbids, so a recognition objective cannot be rapid-cycled.
 */
export interface ScenarioRapidCycle {
  readonly id: string;
  readonly objectiveId: string;
  /** The decision point the rehearsal restores. */
  readonly atTick: number;
  /** How long after it the expected action must be accepted. */
  readonly windowTicks: number;
  /** The learner action type that lands the step, for example `chest-compressions`. */
  readonly actionType: string;
  /**
   * Payload fields the landing action must carry, when the type alone is not the step.
   *
   * Several lessons send one action type for more than one step: a pleural lesson
   * assesses and decompresses through `pneumothorax-response`, an arterial lesson
   * cycles the cuff and levels the transducer through `arterial-line`. Matching on
   * the type alone would let the wrong step close the cycle, which is worse than
   * having no cycle: it would tell a learner they had done the thing they had not.
   */
  readonly actionPayload?: Readonly<Record<string, string | number | boolean>>;
  /**
   * Numeric payload fields the landing action must meet or exceed.
   *
   * Some objectives measure a threshold rather than a value: "at least 95% inspired
   * oxygen". An exact match on 0.95 would tell a learner who set 100% that they had
   * missed the step their own objective scored as met, so a threshold is declared as
   * one. A field may not appear here and in `actionPayload` at once.
   */
  readonly actionAtLeast?: Readonly<Record<string, number>>;
  /** Numeric payload fields the landing action may not exceed: the top of a range. */
  readonly actionAtMost?: Readonly<Record<string, number>>;
  /**
   * Further actions that must each land inside the same window before the cycle
   * does. Either half of a two-action measure alone would close it falsely.
   */
  readonly alsoRequires?: readonly ScenarioRapidCycleStep[];
  /**
   * Anchor the decision point to the learner's own run rather than the timeline.
   *
   * Some crises begin when the learner's actions make them begin: malignant
   * hyperthermia's rigidity starts whenever the volatile reaches the patient. A
   * fixed tick would restore the wrong moment for most learners. With `when` set
   * (a one-comparison state predicate, as a timeline event or pause point uses),
   * the decision point is `atTick` ticks after the first recorded sample of the
   * learner's run that satisfies it, and a run in which it never held is not
   * offered the cycle at all.
   */
  readonly when?: string;
  /**
   * Numeric payload fields whose total, over every matching action inside the
   * window, must meet or exceed the minimum.
   *
   * "At least 1,000 mL within 120 seconds" is met by two 500 mL boluses, and a
   * per-action rule would tell that learner they had missed it. The total runs
   * over the actions the other matchers accept, and only inside the window.
   */
  readonly windowSumAtLeast?: Readonly<Record<string, number>>;
  /**
   * The action type sets state, and its fields may arrive in separate actions.
   *
   * A ventilator action can carry only `fio2`, or only `delivering`. A learner who
   * starts breath delivery and then raises the oxygen has the settings the
   * objective measures, though no single action carries both. With this set, the
   * matchers read the settings in effect, built up over the window's actions of
   * this type in order, and the cycle lands at the first action that completes them.
   */
  readonly cumulativeSettings?: true;
  /**
   * With `cumulativeSettings`, the settings in effect start from the lesson's own
   * starting equipment and every action of this type since the run began, not
   * from the window's first action.
   *
   * Objectives differ here. One reads only what was set inside its window;
   * another reads whatever the machine was set to when the window closed, so a
   * tidal volume set at induction still counts toward minute ventilation after
   * the crisis. A cycle reads it the way its own objective does.
   */
  readonly settingsFromStart?: true;
  /**
   * A minimum on the product of two or more numeric fields, read from the same
   * settings or action the other matchers read.
   *
   * Minute ventilation is tidal volume times rate, and an objective that asks for
   * "minute ventilation at least twice baseline" is met by a deeper breath, a
   * faster rate, or both. No per-field minimum says that without failing one of
   * them. Needs `cumulativeSettings`, because the two fields arrive separately.
   */
  readonly productAtLeast?: {
    readonly fields: readonly string[];
    readonly minimum: number;
  };
  /** Shown when the window closes: at most 160 characters. */
  readonly directive: string;
  /** Where the directive comes from in the scenario's sources. */
  readonly sourceLocator: string;
  /** Cycles before the rehearsal ends: 3 to 6. */
  readonly cycleCap: number;
}

/**
 * On whose authority a state-transition lesson's state holds: a source locator, or a plain
 * statement that it is an Open Sim Lab teaching convention. Exactly one, never both.
 */
export interface ScenarioStateAuthority {
  /** Where the state or change comes from in the scenario's sources. */
  readonly sourceLocator?: string;
  /** Set when it is an Open Sim Lab teaching convention rather than a source's. */
  readonly teachingConvention?: true;
}

/**
 * One authored change of state in a state-transition lesson (knowledge-layer → the Why panel
 * across fidelity classes). The lesson engine logs `<lesson>-<eventId>-<tick>` when it happens,
 * so the Why panel can name what changed, when, and on whose authority. The state it left is
 * not declared: the order these happen in depends on the learner, so the panel reads it from
 * the run (the last transition before this one, or the opening state).
 */
export interface ScenarioTransition extends ScenarioStateAuthority {
  /** The lesson event that marks the change, as the engine logs it: `round-completed`. */
  readonly eventId: string;
  /** The state entered, at most 80 characters, in observed terms only. */
  readonly to: string;
  /**
   * What caused it: written out, at most 160 characters, or named as the lesson objective whose
   * accepted step caused it, in which case the panel shows that objective's statement. One or the
   * other.
   */
  readonly trigger?: string;
  readonly objectiveId?: string;
}

/** A state-transition lesson's states: where it opens, and every authored change after that. */
export interface ScenarioStateTransitions {
  readonly initial: ScenarioStateAuthority & {
    /** The opening state, at most 80 characters. */
    readonly state: string;
  };
  readonly transitions: readonly ScenarioTransition[];
}

export interface Scenario {
  readonly schemaVersion: number;
  readonly metadata: ScenarioMetadata;
  readonly patient: ScenarioPatient;
  readonly equipment: ScenarioEquipment;
  readonly formulary: readonly FormularyEntry[];
  readonly timeline: readonly TimelineEvent[];
  readonly replayPoints?: readonly ScenarioReplayPoint[];
  readonly pausePoints?: readonly ScenarioPausePoint[];
  readonly bookmarks?: readonly ScenarioBookmark[];
  readonly rapidCycle?: readonly ScenarioRapidCycle[];
  readonly stateTransitions?: ScenarioStateTransitions;
  readonly debrief: { readonly rubric: readonly RubricItem[] };
}
