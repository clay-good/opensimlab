/** @vitest-environment jsdom */
/**
 * platform/offline-pwa → Learner sees exactly what is stored: each stored item by name,
 * purpose, and size, with a control to delete each one and one to delete everything.
 */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentRoute } from '@routes/DocumentRoute';
import { PRACTICE_HISTORY_KEY, type PracticeAttempt } from '@anesthesia/catalog/practice-history';

const ATTEMPT: PracticeAttempt = { schemaVersion: 2, moduleId: 'anesthesia', scenarioId: 'routine-induction',
  contentVersion: '0.1.0', goalId: null, completedAt: '2026-09-03T09:30:00.000Z',
  simulatedSeconds: 120, objectives: [{ objectiveId: 'preoxygenate', outcome: 'met' }] };

let values: Map<string, string>;
let container: HTMLElement;
let root: Root;

function open(): void {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(createElement(DocumentRoute, { path: '/privacy' })));
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  values = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  });
  vi.stubGlobal('confirm', () => true);
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.unstubAllGlobals(); });

const rows = () => [...container.querySelectorAll('#stored-data ~ table')]
  .filter((table) => table.querySelector('button')).flatMap((table) => [...table.querySelectorAll('tbody tr')]);
const button = (name: string) => [...container.querySelectorAll('button')]
  .find((candidate) => (candidate.getAttribute('aria-label') ?? candidate.textContent) === name)!;

describe('the stored-data panel', () => {
  it('lists only what is stored, with its purpose and size', () => {
    values.set('opensimlab.sound-on', 'true');
    values.set('opensimlab.review-notes', 'x'.repeat(2048));
    values.set('someone-else.key', 'not ours');
    open();
    const listed = rows().map((row) => row.textContent);
    expect(listed).toHaveLength(2);
    expect(listed[0]).toContain('Sound');
    expect(listed[0]).toContain('Off unless you turn it on.');
    expect(listed[0]).toContain('4 bytes');
    expect(listed[1]).toContain('Content review notes');
    expect(listed[1]).toContain('2.0 KB');
  });

  it('deletes one item, and the practice-history count above it follows', () => {
    values.set(PRACTICE_HISTORY_KEY, JSON.stringify([ATTEMPT]));
    values.set('opensimlab.sound-on', 'true');
    open();
    expect(container.textContent).toContain('1 bounded attempt summary is stored');
    act(() => button('Delete Private practice history').click());
    expect([...values.keys()]).toEqual(['opensimlab.sound-on']);
    expect(container.textContent).toContain('0 bounded attempt summaries are stored');
    expect(container.querySelector('#stored-data ~ [role="status"]')?.textContent).toBe('Deleted from this device: Private practice history.');
  });

  it('deletes everything it lists and nothing else, then says nothing is stored', () => {
    values.set('opensimlab.sound-on', 'true');
    values.set('opensimlab.service-worker-failures', '2');
    values.set('someone-else.key', 'not ours');
    open();
    act(() => button('Delete everything').click());
    expect([...values.keys()]).toEqual(['someone-else.key']);
    expect(container.textContent).toContain('Nothing is stored on this device.');
  });

  it('deletes nothing when the learner declines', () => {
    vi.stubGlobal('confirm', () => false);
    values.set('opensimlab.sound-on', 'true');
    open();
    act(() => button('Delete Sound').click());
    act(() => button('Delete everything').click());
    expect(values.size).toBe(1);
  });

  it('drops the history row when the history is erased by the control above', () => {
    values.set(PRACTICE_HISTORY_KEY, JSON.stringify([ATTEMPT]));
    open();
    act(() => button('Erase practice history').click());
    expect(rows()).toHaveLength(0);
  });

  it('still opens where the browser blocks storage', () => {
    vi.stubGlobal('localStorage', undefined);
    open();
    expect(container.textContent).toContain('Nothing is stored on this device.');
  });
});
