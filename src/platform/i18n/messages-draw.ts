/**
 * The words of a blind draw's own briefing page (deliberate-practice-loop → blind draw).
 *
 * A group of the English source catalog, loaded with the page itself: the route imports
 * `BlindDrawBriefing` only when the link asks for a draw, so neither the page nor these strings
 * are part of what a learner downloads to start an ordinary lesson. The three draw keys the
 * route itself shows (the link, the heading and "starting") stay in the session group.
 */
import type { SourceMessage } from './catalog';
import { registerMessages } from './messages';

export const DRAW_MESSAGES = {
  'blind-draw.intro': { class: 'interface', text: 'The title, the patient\'s problem and what the lesson teaches stay hidden until the debrief, the way a real shift does not announce itself. This is what you need to decide whether to take it now.' },
  'blind-draw.pool': { class: 'interface', text: 'Drawn from {count} of the {total} labs in {module}: the ones whose controls and narration never name the problem, so you have to recognize it yourself.' },
  'blind-draw.none': { class: 'interface', text: 'No lab in this module can be drawn blind yet. Each one names its problem on its own controls or in its narration, because recognizing it is not what that lab teaches.' },
  'blind-draw.note': { class: 'interface', text: 'Content note: {note}' },
  'blind-draw.no-note': { class: 'interface', text: 'No content note. That is not an assurance: lessons are screened for an arrest, a death or a child\'s resuscitation, not read for everything that could upset someone.' },
  'blind-draw.minutes': { class: 'interface', text: 'About {minutes} simulated minutes.' },
  'blind-draw.unseen': { class: 'interface', text: 'Only lessons I have not finished on this device' },
  'blind-draw.start': { class: 'interface', text: 'Start the drawn lesson' },
  'blind-draw.again': { class: 'interface', text: 'Draw again' },
  'blind-draw.again-hint': { class: 'interface', text: 'Drawing again records nothing about this one.' },
  'blind-draw.exhausted': { class: 'interface', text: 'You have finished every lab here that can be drawn blind, on this device. Include finished labs to draw from all of them again.' },
  'blind-draw.back': { class: 'interface', text: 'Back to the list' },
} as const satisfies Readonly<Record<string, SourceMessage>>;

registerMessages(DRAW_MESSAGES);
