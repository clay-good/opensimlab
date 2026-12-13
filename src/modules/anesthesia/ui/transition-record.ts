/**
 * The transition record a state-transition lesson's Why panel shows (knowledge-layer → the Why
 * panel across fidelity classes): the state the lesson is in now, the state it left, the logged
 * observation or accepted action that moved it and its simulated tick, and the authority for it
 * — a source locator, or a plain statement that it is Open Sim Lab's teaching convention.
 *
 * Everything it names was already shown to the learner: it reads only the run's own log, so it
 * cannot name anything before the lesson has revealed it.
 */

import type { EngineEvent } from '@platform/kernel/protocol';
import type { ScenarioObjective, ScenarioStateTransitions } from '../scenarios/types';

export interface TransitionRecord {
  /** The state the lesson is in now. */
  readonly state: string;
  /** The state it left; absent while the lesson is still in its opening state. */
  readonly previous?: string;
  /** What moved it, as the table states it; absent for the opening state. */
  readonly trigger?: string;
  /** The logged message the learner saw when it happened. */
  readonly observed?: string;
  readonly atTick?: number;
  readonly sourceLocator?: string;
  readonly teachingConvention: boolean;
}

/**
 * The engine logs a lesson event as `<lesson>-<eventId>-<tick>`, with the entry's own tick, so
 * an exact suffix match cannot confuse `handoff` with `handoff-refused`. A row may also name the
 * whole logged id, for the few lessons whose events share no common prefix.
 */
function firedTransition(table: ScenarioStateTransitions, entry: EngineEvent) {
  // The shared engine's refusals all start `bad-` and change nothing. Without this,
  // `bad-defibrillation-12` would end with `-defibrillation-12` and fire the arrest lessons' row.
  if (entry.eventId.startsWith('bad-')) return undefined;
  return table.transitions.find((row) => entry.eventId === `${row.eventId}-${entry.tick}`
    || entry.eventId.endsWith(`-${row.eventId}-${entry.tick}`));
}

export function transitionRecord(
  table: ScenarioStateTransitions, log: readonly EngineEvent[],
  objectives: readonly ScenarioObjective[] = [],
): TransitionRecord {
  const fired = log.flatMap((entry) => {
    const row = firedTransition(table, entry);
    return row ? [{ row, entry }] : [];
  });
  const latest = fired.at(-1);
  if (!latest) {
    return {
      state: table.initial.state,
      ...(table.initial.sourceLocator ? { sourceLocator: table.initial.sourceLocator } : {}),
      teachingConvention: table.initial.teachingConvention === true,
    };
  }
  const previous = fired.at(-2)?.row.to ?? table.initial.state;
  const trigger = latest.row.trigger
    ?? objectives.find((objective) => objective.id === latest.row.objectiveId)?.statement;
  return {
    state: latest.row.to,
    previous,
    ...(trigger ? { trigger } : {}),
    observed: latest.entry.message,
    atTick: latest.entry.tick,
    ...(latest.row.sourceLocator ? { sourceLocator: latest.row.sourceLocator } : {}),
    teachingConvention: latest.row.teachingConvention === true,
  };
}
