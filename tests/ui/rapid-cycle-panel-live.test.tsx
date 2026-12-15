/**
 * @vitest-environment jsdom
 *
 * A rapid cycle ends while the learner's eyes are on the monitor: the session
 * pauses, and the panel turns from the objective to the result. A screen reader
 * hears that only if the words change inside a live region that was already there.
 */
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { RapidCyclePanel } from '@anesthesia/ui/RapidCyclePanel';
import { PERSISTENT_VF_CARDIAC_ARREST as SCENARIO } from '@anesthesia/scenarios/persistent-vf-cardiac-arrest';

const point = SCENARIO.rapidCycle![0]!;

describe('the rapid-cycle panel, heard', () => {
  it('announces landing and missing in the live region that held the objective, without reading its buttons', () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    const show = (status: 'waiting' | 'landed' | 'missed') => act(() => root.render(createElement(RapidCyclePanel, {
      point, cycle: 1, status, objectiveStatement: 'Resume chest compressions.', onRetry: () => {}, onFinish: () => {},
    })));

    show('waiting');
    const live = container.querySelector('[role="status"]')!;
    expect(live).not.toBeNull();
    expect(live.textContent).toContain('Resume chest compressions.');

    show('landed');
    expect(live.isConnected).toBe(true);
    expect(live.textContent).toContain('Inside the window.');
    expect(live.querySelector('button')).toBeNull();

    show('missed');
    expect(live.isConnected).toBe(true);
    expect(live.textContent).toContain(point.directive);
    expect(live.querySelector('button')).toBeNull();
    expect(container.textContent).toContain('Try the cycle again');

    act(() => root.unmount());
    container.remove();
  });
});
