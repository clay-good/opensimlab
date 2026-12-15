/**
 * @vitest-environment jsdom
 *
 * The Why panel in a lesson drawn blind (knowledge-layer → hidden state does not leak through the
 * explanation). Until the debrief it names only what the learner has observed: no authored state
 * name, trigger, objective or source locator, no contributor label that names a hidden cause, and
 * no explainer whose title would. Checked over every row of every transition table in the
 * catalogue, and against the ordinary panel, which must still name all of it.
 */
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Attribution, EngineEvent } from '@platform/kernel/protocol';
import { FACILITATED_SCENARIOS } from '@platform/facilitation/scenario-catalog';
import { EXPLAINERS } from '@anesthesia/content/explainers';
import { HIDDEN_CAUSE_TERMS, TERM_EXPLAINER_IDS, WhyPanel } from '@anesthesia/ui/WhyPanel';
import { transitionRecord, type TransitionRecord } from '@anesthesia/ui/transition-record';
import type { WhySource } from '@anesthesia/ui/why-source';

const OBSERVED = 'The log line the learner saw.';

function render(props: { transition?: TransitionRecord; attribution?: readonly Attribution[]; authoredExplanation?: string; withheld: boolean }) {
  const container = document.createElement('div');
  const contributors = props.attribution ?? [];
  // A transition record or an authored explanation is a state-transition lesson's; ranked
  // contributors alone are a closed-loop lesson's.
  const source: WhySource = props.transition || props.authoredExplanation
    ? { fidelityClass: 'state_transition', transition: props.transition ?? { state: 'Authored opening state', teachingConvention: true }, contributors,
      ...(props.authoredExplanation ? { authoredExplanation: props.authoredExplanation } : {}) }
    : { fidelityClass: 'closed_loop_physiology', contributors };
  container.innerHTML = renderToStaticMarkup(<WhyPanel open field="meanArterialMmHg" value={62}
    source={source} withheld={props.withheld}
    onClose={() => {}} onOpenExplainer={() => {}} onOpenDrugCard={() => {}} />);
  const names = [...container.querySelectorAll('[aria-label]')].map((element) => element.getAttribute('aria-label'));
  return [container.textContent ?? '', ...names].join('\n');
}

const TABLED = FACILITATED_SCENARIOS.filter((entry) => entry.scenario.stateTransitions);

describe('the Why panel in a lesson drawn blind', () => {
  it('covers every lesson that declares a transition table', () => {
    expect(TABLED.length).toBeGreaterThanOrEqual(217);
  });

  it('names no authored state, trigger, objective or source before the debrief, for every row in the catalogue', () => {
    const leaks: string[] = [];
    let rows = 0;
    for (const { moduleRoute, scenario } of TABLED) {
      const table = scenario.stateTransitions!;
      const objectives = scenario.metadata.objectives;
      const withheldTexts = [
        scenario.metadata.title, table.initial.state, table.initial.sourceLocator,
        ...objectives.map((objective) => objective.statement),
      ];
      const records = [transitionRecord(table, [], objectives), ...table.transitions.map((row) => {
        rows += 1;
        withheldTexts.push(row.to, row.trigger, row.sourceLocator);
        const log: EngineEvent[] = [{ tick: 60, severity: 'info', category: 'lesson', message: OBSERVED, eventId: `${row.eventId}-60` }];
        return transitionRecord(table, log, objectives);
      })];
      for (const record of records) {
        const text = render({ transition: record, withheld: true });
        for (const value of withheldTexts) {
          if (value && text.includes(value)) leaks.push(`${moduleRoute}:${scenario.metadata.id} names "${value}"`);
        }
        if (record.previous !== undefined) expect(text).toContain(`when the log showed: ${OBSERVED}`);
        expect(text).toMatch(record.teachingConvention ? /teaching convention/ : /published source, named in the debrief/);
      }
    }
    expect(rows).toBeGreaterThan(1000);
    expect([...new Set(leaks)]).toEqual([]);
  });

  it('still names the state, its trigger and its source when the lesson was not drawn blind', () => {
    const { scenario } = TABLED.find((entry) => entry.scenario.stateTransitions!.transitions.some((row) => row.sourceLocator))!;
    const table = scenario.stateTransitions!;
    const row = table.transitions.find((candidate) => candidate.sourceLocator)!;
    const record = transitionRecord(table, [{ tick: 60, severity: 'info', category: 'lesson', message: OBSERVED, eventId: `${row.eventId}-60` }], scenario.metadata.objectives);
    const text = render({ transition: record, withheld: false });
    expect(text).toContain(row.to);
    expect(text).toContain(`Source: ${row.sourceLocator}`);
  });

  it('ranks a hidden cause without naming it, or offering the explainer that would', () => {
    const terms = [...HIDDEN_CAUSE_TERMS].map((termId, index) => ({
      termId, label: `Label naming ${termId}`, contribution: -(index + 1), share: 1 / HIDDEN_CAUSE_TERMS.size, teachingModel: true,
    }));
    const attribution: Attribution[] = [{ variable: 'meanArterialMmHg', terms }];
    const explainerTitles = [...new Set([...HIDDEN_CAUSE_TERMS].map((termId) => TERM_EXPLAINER_IDS[termId]))]
      .map((id) => EXPLAINERS.find((explainer) => explainer.id === id)!.title);
    const blind = render({ attribution, withheld: true });
    for (const term of terms) expect(blind).not.toContain(term.label);
    for (const title of explainerTitles) expect(blind).not.toContain(title);
    expect(blind.match(/named in the debrief/g)).toHaveLength(terms.length);

    const open = render({ attribution, withheld: false });
    for (const term of terms) expect(open).toContain(term.label);
    for (const title of explainerTitles) expect(open).toContain(title);
  });

  it('keeps a treatment the learner chose, and the plain physiology, named', () => {
    const attribution: Attribution[] = [{ variable: 'meanArterialMmHg', terms: [
      { termId: 'epinephrine-alpha', label: 'Epinephrine alpha effect', contribution: 8, share: 0.5, teachingModel: false },
      { termId: 'propofol-vasodilation', label: 'Propofol vasodilation', contribution: -8, share: 0.5, teachingModel: false },
    ] }];
    const text = render({ attribution, withheld: true });
    expect(text).toContain('Epinephrine alpha effect');
    expect(text).toContain('Propofol vasodilation');
  });

  it('holds a lesson\'s own authored explanation for the debrief', () => {
    const explanation = 'Magnesium is high because the infusion kept running into failing kidneys.';
    expect(render({ authoredExplanation: explanation, withheld: true })).not.toContain(explanation);
    expect(render({ authoredExplanation: explanation, withheld: false })).toContain(explanation);
  });
});
