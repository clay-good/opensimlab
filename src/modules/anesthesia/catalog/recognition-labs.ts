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
 * The working diagnosis and procedure are withheld by the cockpit itself, so they are not part of
 * the rule. `tests/unit/recognition-labs.test.ts` pins the set the rule gives today.
 */
import type { Scenario } from '@anesthesia/scenarios/types';
import type { LessonTray } from '@anesthesia/ui/lesson-tray';
import { supportsObstructivePleuralShock } from '../../emergency-medicine/obstructive-shock-tension-pneumothorax';

/** Title words too general to name anything. */
const GENERIC_TITLE_WORDS = new Set(['patient', 'during', 'after', 'under', 'routine', 'early', 'general']);

/** The distinctive words of a title that a message must not repeat. */
export function namingWords(title: string): string[] {
  return [...new Set(title.toLowerCase().match(/[a-z]{5,}/g) ?? [])]
    .filter((word) => !GENERIC_TITLE_WORDS.has(word));
}

export function isRecognitionLab(scenario: Scenario, trays: readonly LessonTray[]): boolean {
  if (trays.some((tray) => tray.supports(scenario))) return false;
  if (supportsObstructivePleuralShock(scenario)) return false;
  const words = namingWords(scenario.metadata.title);
  return !scenario.timeline.some((event) => {
    const message = (event.message ?? '').toLowerCase();
    return words.some((word) => new RegExp(`\\b${word}`).test(message));
  });
}
