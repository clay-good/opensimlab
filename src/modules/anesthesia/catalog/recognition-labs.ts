/**
 * Which labs a blind draw may hand out (deliberate-practice-loop → blind draw).
 *
 * A blind draw is only blind if nothing in the session names the lab before the learner has
 * worked it out. Most labs cannot meet that, and not by mistake: a protocol lab's tray names its
 * pathway on its buttons ("Activate STEMI pathway + primary PCI"), and many labs' opening
 * narration says what they model ("This case models an observable pattern of anaphylaxis…"),
 * because recognising the condition is not what they teach. The maintainer chose, on
 * December 13, 2026, to draw only from labs that do keep it hidden, rather than relabel every
 * tray or merely warn.
 *
 * The rule is mechanical, so the pool follows the content rather than a list someone must keep:
 *   1. no lesson tray serves the lab (a tray names its pathway), including the one tray the
 *      action cockpit still draws inline;
 *   2. no timeline message, at any tick, uses a distinctive word of the lab's title.
 *   3. the lab is not one whose own in-session feedback names it, which only running the engine
 *      can show, so those are listed below with their reason and a test re-proves each.
 * The working diagnosis and procedure are withheld by the cockpit itself, so they are not part of
 * the rule. `tests/unit/recognition-labs.test.ts` pins the set the rule gives today, and runs every
 * drawable lab's four reference paths through the engine to check no log line names it unasked.
 */
import type { Scenario } from '@anesthesia/scenarios/types';
import type { LessonTray } from '@anesthesia/ui/lesson-tray';
import { supportsObstructivePleuralShock } from '../../emergency-medicine/obstructive-shock-tension-pneumothorax';

/**
 * Labs that pass the static rule but name themselves in their own feedback during the run. Keyed
 * by scenario id; the test fails if a listed lab stops doing so, so the list cannot go stale.
 */
export const NAMES_ITSELF_IN_SESSION: Readonly<Record<string, string>> = {
  'emergence-with-residual-blockade': 'Reviewing the quantitative monitor answers that clinical signs "do not exclude residual blockade", whatever the ratio shows.',
};

/** Title words too general to name anything. */
// "Induction" is here because every anesthesia lab begins with one: the word says nothing about
// which lab this is.
const GENERIC_TITLE_WORDS = new Set(['patient', 'during', 'after', 'under', 'routine', 'early', 'general', 'induction']);

/** The distinctive words of a title that a message must not repeat. */
export function namingWords(title: string): string[] {
  return [...new Set(title.toLowerCase().match(/[a-z]{5,}/g) ?? [])]
    .filter((word) => !GENERIC_TITLE_WORDS.has(word));
}

/** Does this text use a distinctive word of the lab's title? */
export function namesLab(text: string, scenario: Scenario): boolean {
  const lower = text.toLowerCase();
  return namingWords(scenario.metadata.title).some((word) => new RegExp(`\\b${word}`).test(lower));
}

export function isRecognitionLab(scenario: Scenario, trays: readonly LessonTray[]): boolean {
  if (scenario.metadata.id in NAMES_ITSELF_IN_SESSION) return false;
  if (trays.some((tray) => tray.supports(scenario))) return false;
  if (supportsObstructivePleuralShock(scenario)) return false;
  return !scenario.timeline.some((event) => namesLab(event.message ?? '', scenario));
}
