/**
 * Waits until a route has finished loading the parts of its page it fetches on demand: the
 * debrief, and a blind draw's briefing. Both are dynamic imports, so they are not part of what a
 * learner downloads to start a lesson (tests/unit/module-chunking.test.ts), and both show an
 * `aria-busy` placeholder until they arrive.
 *
 * Each poll flushes React inside its own `act`. One `act` around the whole wait would hold back
 * the very update the wait is for.
 */
import { act } from 'react';
import { vi } from 'vitest';

export function settleRoute(container: HTMLElement): Promise<void> {
  return vi.waitFor(async () => {
    await act(async () => { await Promise.resolve(); });
    if (container.querySelector('[aria-busy="true"]')) throw new Error('the route is still loading part of its page');
  }, { timeout: 15_000 });
}
