/**
 * What the Why panel explains from, chosen by the lesson's fidelity class (knowledge-layer → the
 * Why panel across fidelity classes). One class, one source, picked here and nowhere else:
 *
 * | Fidelity class           | Source                                                    |
 * | ------------------------ | --------------------------------------------------------- |
 * | `closed_loop_physiology` | the engine's ranked contributors, with this run's numbers |
 * | `state_transition`       | the transition record, read from the lesson's own table   |
 * | `branching_encounter`    | the branch record; no lesson in the catalogue is one yet  |
 *
 * `tests/unit/why-source.test.ts` resolves every lesson in the catalogue through this file.
 */

import type { Attribution, EngineEvent } from '@platform/kernel/protocol';
import type { FidelityClass } from '@platform/catalog/scenario-completion';
import type { Scenario } from '../scenarios/types';
import { transitionRecord, type TransitionRecord } from './transition-record';

/**
 * Each module's fidelity class, as the completion catalogue publishes it for every lesson in it:
 * anesthesia runs its lessons on the closed-loop physiology, every other module on authored states.
 */
export function fidelityClassOf(moduleId: string): FidelityClass {
  return moduleId === 'anesthesia' ? 'closed_loop_physiology' : 'state_transition';
}

/**
 * A branching encounter's record, as far as the spec states it: the branch taken, the decision or
 * omission that selected it with its tick, and the authored consequence with its authority. An
 * omission says only that the expected step was not recorded by the threshold, never that the
 * learner forgot or failed it.
 */
export interface BranchRecord {
  readonly branch: string;
  readonly selectedBy:
    | { readonly kind: 'decision'; readonly decision: string }
    | { readonly kind: 'omission'; readonly expected: string };
  /** When the decision was recorded, or the declared threshold the omission passed. */
  readonly atTick: number;
  readonly consequence: string;
  readonly sourceLocator?: string;
  readonly teachingConvention: boolean;
}

export type WhySource =
  | {
    readonly fidelityClass: 'closed_loop_physiology';
    readonly contributors: readonly Attribution[];
  }
  | {
    readonly fidelityClass: 'state_transition';
    readonly transition: TransitionRecord;
    /**
     * Some of these lessons run physiology underneath (most of critical care), and the panel
     * has always ranked it below the record; a lesson with its own authored explanation shows
     * that instead, because the physiology under it is unrelated.
     */
    readonly contributors: readonly Attribution[];
    readonly authoredExplanation?: string;
  }
  | {
    readonly fidelityClass: 'branching_encounter';
    readonly branch: BranchRecord;
  };

export interface WhySourceInput {
  readonly fidelityClass: FidelityClass;
  readonly scenario: Pick<Scenario, 'metadata' | 'stateTransitions'>;
  readonly log: readonly EngineEvent[];
  readonly attribution: readonly Attribution[];
  readonly authoredExplanation?: string;
}

export function whySource({ fidelityClass, scenario, log, attribution, authoredExplanation }: WhySourceInput): WhySource {
  switch (fidelityClass) {
    case 'closed_loop_physiology':
      return { fidelityClass, contributors: attribution };
    case 'state_transition': {
      const table = scenario.stateTransitions;
      if (!table) throw new Error(`${scenario.metadata.id} is a state-transition lesson with no transition table`);
      return {
        fidelityClass,
        transition: transitionRecord(table, log, scenario.metadata.objectives),
        contributors: attribution,
        ...(authoredExplanation ? { authoredExplanation } : {}),
      };
    }
    case 'branching_encounter':
      // No lesson declares a branch table, so there is nothing to read a branch from yet.
      throw new Error(`${scenario.metadata.id} is a branching encounter, and no branch table exists to explain it`);
  }
}
