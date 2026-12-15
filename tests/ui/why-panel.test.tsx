/**
 * @vitest-environment jsdom
 *
 * The Why panel's reading list.
 *
 * The panel names the term that moved a number whatever happens, but the
 * explainer behind it is the point of opening the panel. The terms added most
 * recently — hypoxic tachycardia, hypoxic myocardial failure, the volatile's
 * effect on the circulation — had no entry, so the learner most in need of the
 * safe-apnoea explainer was the one who would not be offered it.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { TERM_EXPLAINER_IDS, WhyPanel } from '@anesthesia/ui/WhyPanel';
import { EXPLAINERS } from '@anesthesia/content/explainers';
import type { TransitionRecord } from '@anesthesia/ui/transition-record';
import type { BranchRecord } from '@anesthesia/ui/why-source';

it.each(['etco2MmHg', 'fio2', 'meanArterialMmHg'] as const)('keeps authored %s explanations separate from generic physiology attribution', (field) => {
  const explanation = 'These are authored teaching states, not predicted physiology or treatment kinetics.';
  const markup = renderToStaticMarkup(<WhyPanel open field={field}
    value={field === 'meanArterialMmHg' ? 71 : null}
    source={{ fidelityClass: 'state_transition', transition: { state: 'Authored opening state', teachingConvention: true }, authoredExplanation: explanation,
      contributors: [{ variable: field, terms: [{ termId: 'propofol-vasodilation', label: 'Unrelated drug effect', contribution: -10, share: 1, teachingModel: true }] }] }}
    onClose={() => {}} onOpenExplainer={() => {}} onOpenDrugCard={() => {}} />);
  const container = document.createElement('div'); container.innerHTML = markup;
  expect(container.querySelector('.numeric')?.textContent?.trim()).toMatch(field === 'meanArterialMmHg' ? /^71/ : /^--/);
  expect(container.textContent).toContain(explanation);
  expect(container.textContent).not.toContain('Unrelated drug effect');
  expect(container.textContent).not.toContain('Ranked contributors');
  expect(container.textContent).not.toContain('baseline puts it');
});

/**
 * Every attribution term id the physiology can emit, read from the source.
 *
 * Read rather than listed, so a term added to the engine appears here without
 * anyone remembering to add it — which is exactly what did not happen last time.
 */
function emittedTerms(): string[] {
  const dir = join(process.cwd(), 'src/modules/anesthesia/physiology');
  const found = new Set<string>();
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.ts')) continue;
    const source = readFileSync(join(dir, name), 'utf8');
    // Driver tuples: ['term-id', 'Label', value, teaching]
    for (const match of source.matchAll(/\[\s*'([a-z0-9-]+)',\s*'[^']+',/g)) found.add(match[1]!);
    // Direct recorder calls: recorder.add(variable, 'term-id', ...)
    for (const match of source.matchAll(/recorder\.add\([^,]+,\s*'([a-z0-9-]+)'/g)) found.add(match[1]!);
  }
  return [...found].sort();
}

describe('every term the engine can emit has something to read', () => {
  const terms = emittedTerms();

  it('finds the terms at all, so this file is not passing on an empty list', () => {
    expect(terms.length).toBeGreaterThan(10);
    expect(terms).toContain('propofol-vasodilation');
    expect(terms).toContain('hypoxic-myocardial-failure');
  });

  it.each(emittedTerms().map((term) => [term] as const))('%s', (term) => {
    const explainerId = TERM_EXPLAINER_IDS[term];
    expect(explainerId, `${term} has no explainer; add one to TERM_EXPLAINERS`).toBeDefined();
    expect(EXPLAINERS.some((explainer) => explainer.id === explainerId),
      `${term} points at explainer "${explainerId}", which does not exist`).toBe(true);
  });

  it('points at no explainer that does not exist', () => {
    // The other direction: a mapping left behind after an explainer is renamed
    // would silently stop offering the reading.
    const ids = new Set(EXPLAINERS.map((explainer) => explainer.id));
    for (const [term, explainerId] of Object.entries(TERM_EXPLAINER_IDS)) {
      expect(ids, `${term} points at a missing explainer`).toContain(explainerId);
    }
  });

  it('sends every hypoxic term to the safe-apnoea explainer', () => {
    // They all raise the same question: how much time was there, and what was
    // spent of it.
    for (const term of terms.filter((candidate) => candidate.startsWith('hypoxic-'))) {
      expect(TERM_EXPLAINER_IDS[term]).toBe('preoxygenation-and-safe-apnea-time');
    }
  });
});

/**
 * A state-transition lesson's Why panel names the state it is in, what moved it there and when,
 * and on whose authority — a source, or a plain teaching-convention label, never neither.
 */
describe('the transition record in a state-transition lesson', () => {
  const render = (transition: TransitionRecord) => {
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(<WhyPanel open field="heartRateBpm" value={110}
      source={{ fidelityClass: 'state_transition', transition, contributors: [] }}
      onClose={() => {}} onOpenExplainer={() => {}} onOpenDrugCard={() => {}} />);
    return container.textContent ?? '';
  };

  it('names the latest change, the state it left, its tick, and its teaching-convention label', () => {
    const text = render({ state: 'A further round unchanged', previous: 'Day five, off course',
      trigger: 'The observations were repeated unchanged.', observed: 'Heart rate 110/min, unchanged.',
      atTick: 27_000, teachingConvention: true });
    expect(text).toContain('This lesson is in an authored state: A further round unchanged');
    expect(text).toContain('It moved here from: Day five, off course');
    expect(text).toContain('What moved it, at 00:45:00: The observations were repeated unchanged.');
    expect(text).toContain('What the log showed then: Heart rate 110/min, unchanged.');
    expect(text).toContain('Open Sim Lab teaching convention');
    expect(text).not.toContain('Source:');
  });

  it('names the opening state and its source before anything has changed', () => {
    const text = render({ state: 'Day five, off course', sourceLocator: 'Kornmann 2014, results', teachingConvention: false });
    expect(text).toContain('It has been in this state since the lesson opened.');
    expect(text).toContain('Source: Kornmann 2014, results');
    expect(text).not.toContain('teaching convention');
  });
});

/**
 * No lesson is a branching encounter yet, so the branch record is exercised here only, on a
 * record written for the test. The spec's rule: an omission is stated as what was not recorded by
 * the threshold, never as the learner forgetting or failing it.
 */
describe('the branch record in a branching encounter', () => {
  const render = (branch: BranchRecord, withheld = false) => {
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(<WhyPanel open field="heartRateBpm" value={110} withheld={withheld}
      source={{ fidelityClass: 'branching_encounter', branch }}
      onClose={() => {}} onOpenExplainer={() => {}} onOpenDrugCard={() => {}} />);
    return [container.textContent ?? '', ...[...container.querySelectorAll('[aria-label]')].map((element) => element.getAttribute('aria-label'))].join('\n');
  };
  const omission: BranchRecord = { branch: 'Escalation called late', selectedBy: { kind: 'omission', expected: 'A call to the senior on duty' },
    atTick: 600, consequence: 'The senior arrives after the second set of observations.', sourceLocator: 'Synthetic 2026, section 2', teachingConvention: false };

  it('names the branch, the decision that selected it with its time, the consequence and its source', () => {
    const text = render({ ...omission, selectedBy: { kind: 'decision', decision: 'Observations repeated in an hour' } });
    expect(text).toContain('This encounter followed an authored branch: Escalation called late');
    expect(text).toContain('It followed from what was recorded at 00:01:00: Observations repeated in an hour');
    expect(text).toContain('The authored consequence: The senior arrives after the second set of observations.');
    expect(text).toContain('Source: Synthetic 2026, section 2');
  });

  it('states an omission as what was not recorded by the threshold, without judging the learner', () => {
    const text = render(omission);
    expect(text).toContain('By 00:01:00, this had not been recorded: A call to the senior on duty');
    expect(text).not.toMatch(/forg[eo]t|fail|unsafe/i);
    expect(render({ ...omission, sourceLocator: undefined, teachingConvention: true })).toContain('Open Sim Lab teaching convention');
  });

  it('names no branch, expected step, consequence or source when drawn blind', () => {
    const text = render(omission, true);
    for (const named of [omission.branch, 'A call to the senior on duty', omission.consequence, omission.sourceLocator!]) expect(text).not.toContain(named);
    expect(text).toContain('published source, named in the debrief');
  });
});
