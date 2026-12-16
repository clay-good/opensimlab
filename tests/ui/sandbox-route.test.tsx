/**
 * @vitest-environment jsdom
 *
 * The pharmacology sandbox page as a learner opens it
 * (learning/knowledge-layer → The Sandbox). Rendered from the address, because
 * the state lives in the URL and a shared link has to open exactly what it says.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { runFluidOnProfile } from '@anesthesia/sandbox/fluid-run';
import { SandboxRoute } from '@routes/SandboxRoute';
import { SCENARIOS } from '@anesthesia/scenarios';
import { authoredValues, sandboxCatalogue, sandboxQuery } from '@anesthesia/sandbox/pharmacology-sandbox';

const catalogue = sandboxCatalogue(SCENARIOS);

function page(search: string): string {
  window.history.replaceState(null, '', `/anesthesia/sandbox${search}`);
  return renderToStaticMarkup(createElement(SandboxRoute));
}
const text = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, '\'').replace(/\s+/g, ' ');

describe('the pharmacology sandbox page', () => {
  it('opens on a default bolus with both plots, the values in a table, the model\'s source and a case to go to', () => {
    const markup = page('');
    const body = text(markup);
    expect(body).toContain('Sandbox');
    expect(body).toContain('Pharmacology');
    expect((markup.match(/<svg[^>]*role="img"/g) ?? []).length).toBe(2);
    expect(markup).toContain('<table>');
    expect(body).toContain('Model: Eleveld');
    expect(markup).toContain('href="/anesthesia/scenario/routine-induction"');
    // Every input is a choice from the lessons; nothing here is typed.
    expect(markup).not.toMatch(/type="(number|text)"/);
    expect(markup).not.toContain('<textarea');
  });

  it('Scenario: A learner can isolate one variable', () => {
    const ages = authoredValues(catalogue, 'ageYears');
    const values = [ages[0]!, 45, ages.at(-1)!];
    const markup = page(`?${sandboxQuery({ modelId: 'propofol-schnider-1998', patientId: 'routine-induction', dose: 100, minutes: 10,
      vary: { covariate: 'ageYears', values } })}`);
    // One polyline per age on each plot, and one table row per age.
    expect((markup.match(/<polyline/g) ?? []).length).toBe(values.length * 2);
    expect((markup.match(/<tr>/g) ?? []).length).toBe(values.length + 1);
    // The child is outside Schnider's adult envelope: drawn, dimmed and dashed, and labelled.
    expect(markup).toContain('stroke-dasharray="6 4"');
    expect(markup).toContain('var(--text-tertiary)');
    expect(text(markup)).toContain('Out of range');
  });

  it('refuses a link it cannot honour and says so, rather than drawing a guess', () => {
    const body = text(page('?model=propofol-eleveld-2018&patient=routine-induction&dose=999&minutes=10'));
    expect(body).toContain('That link could not be opened');
    expect(body).toContain('999 mg is not a dose any lesson');
  });

  it('Scenario: the physiology view shows a healthy adult desaturating on Benumof\'s clock, and labels what it rests on', () => {
    const markup = page('?view=physiology&profile=healthy&fio2=1&pattern=apnea&minutes=10');
    const body = text(markup);
    expect(body).toContain('Physiology: oxygen during apnoea');
    expect((markup.match(/<svg[^>]*role="img"/g) ?? []).length).toBe(2);
    const minutes = Number(/Saturation reached 90% after ([\d.]+) minutes/.exec(body)?.[1]);
    expect(Math.abs(minutes - 8) / 8).toBeLessThanOrEqual(0.2);
    expect(body).toContain('Held to a published result');
    expect(text(page('?view=physiology&profile=term-pregnancy&fio2=1&pattern=apnea&minutes=10'))).toContain('Teaching calibration');
    expect(markup).toContain('href="/anesthesia/scenario/rapid-desaturation"');
  });

  it('Scenario: the circulation view shows the baroreflex answering blood loss, labelled from the engine', () => {
    const markup = page('?view=circulation&lesson=routine-induction&vasodilation=0&loss=20&vasopressor=0&minutes=5');
    const body = text(markup);
    expect(body).toContain('Circulation: the baroreflex');
    expect((markup.match(/<svg[^>]*role="img"/g) ?? []).length).toBe(2);
    const match = /heart rate (\d+) to (\d+)\/min/.exec(body)!;
    expect(Number(match[2])).toBeGreaterThan(Number(match[1]));
    expect(body).toContain('Not marked as a teaching term');
    // A vasopressor on top raises the pressure past rest, and the same reflex slows the heart instead.
    const pressed = text(page('?view=circulation&lesson=routine-induction&vasodilation=0&loss=20&vasopressor=1&minutes=5'));
    expect(pressed).toContain('Teaching term');
    const slowed = /heart rate (\d+) to (\d+)\/min/.exec(pressed)!;
    expect(Number(slowed[2])).toBeLessThan(Number(slowed[1]));
    expect(markup).toContain('href="/anesthesia/scenario/hypotension-after-induction"');
    // The reverse link: the explainer that points here, and the case it demonstrates.
    expect(body).toContain('Vasodilation is not hypovolaemia');
  });
});

/**
 * The fluid view runs the virtual patient in a worker, so its results arrive
 * after the first paint. jsdom has no Worker; this one answers on the next task
 * with the same run the real worker computes, so the page is tested end to end.
 */
class SameThreadWorker extends EventTarget {
  /** Set to make the next runs fail as a worker that cannot start would. */
  static failing = false;
  /** Replies waiting for `release`, or null to reply at once. A timer alone can beat the assertion on a busy machine. */
  static held: (() => void)[] | null = null;
  static async release() {
    const replies = SameThreadWorker.held ?? [];
    SameThreadWorker.held = null;
    await act(async () => { for (const reply of replies) reply(); });
  }
  postMessage(data: { id: number; profile: Parameters<typeof runFluidOnProfile>[0]; state: Parameters<typeof runFluidOnProfile>[1] }) {
    const reply = SameThreadWorker.failing
      ? () => { this.dispatchEvent(new Event('error')); }
      : () => { this.dispatchEvent(new MessageEvent('message', { data: { id: data.id, run: runFluidOnProfile(data.profile, data.state) } })); };
    if (SameThreadWorker.held) SameThreadWorker.held.push(reply);
    else setTimeout(reply, 0);
  }
}

async function livePage(search: string): Promise<string> {
  window.history.replaceState(null, '', `/anesthesia/sandbox${search}`);
  const container = document.createElement('div');
  const root = createRoot(container);
  await act(async () => { root.render(createElement(SandboxRoute)); });
  for (let attempt = 0; attempt < 50 && container.textContent.includes('Running the volume model'); attempt += 1) {
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 10)); });
  }
  const markup = container.innerHTML;
  act(() => root.unmount());
  return markup;
}

describe('the fluid view', () => {
  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('Worker', SameThreadWorker);
  });
  afterAll(() => { vi.unstubAllGlobals(); });

  it('says it is running before the worker answers, rather than drawing nothing silently', () => {
    expect(text(page('?view=fluid&lesson=routine-induction&loss=30&crystalloid=1000&redcells=0&minutes=5'))).toContain('Running the volume model');
  });

  it('counts one red-cell unit in the singular', () => {
    const body = text(page('?view=fluid&lesson=routine-induction&loss=30&crystalloid=1000&redcells=0&minutes=5'));
    expect(body).toContain('1 unit');
    expect(body).not.toContain('1 units');
    expect(body).toContain('2 units');
  });

  it('Scenario: the fluid view plots pressure and oxygen delivery with each input labelled, and stops above the patient\'s own volume', async () => {
    const markup = await livePage('?view=fluid&lesson=routine-induction&loss=30&crystalloid=1000&redcells=0&minutes=5');
    const body = text(markup);
    expect(body).toContain('Fluid: volume and oxygen delivery');
    expect((markup.match(/<svg[^>]*role="img"/g) ?? []).length).toBe(2);
    expect(body).toContain('Not marked as a teaching term');
    expect(body).toContain('Teaching calibration');
    expect(body).toMatch(/haemoglobin [\d.]+ to [\d.]+ g\/dL/);
    expect(markup).toContain('href="/anesthesia/scenario/unexpected-intraoperative-hemorrhage"');
    // Every input is a choice from the lessons; nothing here is typed.
    expect(markup).not.toMatch(/type="(number|text)"/);
    // Fluid into a full circulation: the model has no overload term, so nothing past time zero is drawn.
    const over = await livePage('?view=fluid&lesson=routine-induction&loss=0&crystalloid=500&redcells=0&minutes=5');
    expect((over.match(/<svg[^>]*role="img"/g) ?? []).length).toBe(0);
    expect(text(over)).toContain('Nothing past time zero is drawn');
  });

  it('announces the run\'s result in the same live region that said it was running', async () => {
    // A screen reader speaks a live region's changes, not a region that arrives already
    // filled, so the "running" status must stay in place and take the result's words.
    for (const search of ['?view=fluid&lesson=routine-induction&loss=30&crystalloid=1000&redcells=0&minutes=5',
      '?view=fluid&lesson=routine-induction&loss=0&crystalloid=500&redcells=0&minutes=5']) {
      window.history.replaceState(null, '', `/anesthesia/sandbox${search}`);
      const container = document.createElement('div');
      document.body.append(container);
      const root = createRoot(container);
      SameThreadWorker.held = [];
      await act(async () => { root.render(createElement(SandboxRoute)); });
      const status = [...container.querySelectorAll('[role="status"]')].find((node) => node.textContent.includes('Running the volume model'))!;
      expect(status).toBeDefined();
      await SameThreadWorker.release();
      expect(status.isConnected).toBe(true);
      expect(status.textContent).toMatch(/blood volume/);
      expect(container.querySelectorAll('[role="status"]').length).toBe(1);
      act(() => root.unmount());
      container.remove();
    }
  });

  it('announces a failed run in that same live region', async () => {
    SameThreadWorker.failing = true;
    SameThreadWorker.held = [];
    window.history.replaceState(null, '', '/anesthesia/sandbox?view=fluid&lesson=routine-induction&loss=30&crystalloid=1000&redcells=0&minutes=5');
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => { root.render(createElement(SandboxRoute)); });
    const status = container.querySelector('[role="status"]')!;
    expect(status.textContent).toContain('Running the volume model');
    await SameThreadWorker.release();
    expect(status.isConnected).toBe(true);
    expect(status.textContent).toContain('The volume model could not be run');
    act(() => root.unmount());
    container.remove();
    SameThreadWorker.failing = false;
  });

  it('offers a child\'s lesson no red cells, and refuses a link that asks for them', () => {
    const child = SCENARIOS.find((scenario) => scenario.patient.ageYears < 18)!.metadata.id;
    expect(text(page(`?view=fluid&lesson=${child}&loss=20&crystalloid=0&redcells=0&minutes=5`))).toContain('No lesson gives a child packed red cells');
    expect(text(page(`?view=fluid&lesson=${child}&loss=20&crystalloid=0&redcells=1&minutes=5`))).toContain('That link could not be opened');
  });
});
