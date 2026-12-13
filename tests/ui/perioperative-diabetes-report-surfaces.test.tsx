/**
 * @vitest-environment jsdom
 * @vitest-environment-options {"url":"https://opensimlab.com/"}
 * Real route, forms, projection, and Worker validator; session and Cockpit are mocked.
 * Requests are intercepted. No production Turnstile, Worker, or D1 is contacted.
 */
import { act } from 'react';
import { settleRoute } from './settle-route';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionState } from '@platform/session/session-store';
import type { LearnerAction } from '@platform/kernel/protocol';
import type { ScenarioReportRequest } from '@platform/reporting/contracts';
import { AnesthesiaEngine, ENGINE_VERSION } from '@anesthesia/engine';
import { APP_VERSION } from '@platform/governance/status';
import { ACKNOWLEDGEMENT_KEY } from '@platform/safety/not-for-clinical-use';
import { collectReportEquipmentContext } from '@routes/AnesthesiaRoute';
import { EndocrineMetabolicRoute } from '@routes/modules/endocrine-metabolic';
import { PERIOPERATIVE_DIABETES_INSULIN_CONTINUITY as SCENARIO } from '../../src/modules/endocrine-metabolic/scenarios/perioperative-diabetes-insulin-continuity';
import { PERIOPERATIVE_DIABETES_EARLY_TICKS, PERIOPERATIVE_DIABETES_RESPONSE_TICKS } from '../../src/modules/endocrine-metabolic/perioperative-diabetes';
import { validateReportPayload } from '../../workers/reports/src/index.mjs';

const harness = vi.hoisted(() => ({ session: null as unknown as SessionState, actions: [] as LearnerAction[], build: vi.fn() }));
vi.mock('@platform/session/session-store', () => ({
  useSession: () => harness.session, sessionInternals: () => ({ recorder: { build: harness.build } }),
}));
vi.mock('@anesthesia/ui/Cockpit', () => ({
  Cockpit: ({ demonstrating, onReportSource, onTakeControls }: {
    demonstrating: boolean; onReportSource: () => void; onTakeControls: () => void;
  }) => <main data-testid="route-cockpit" data-demonstrating={demonstrating}>
    <button onClick={onReportSource}>Report this source</button><button onClick={onTakeControls}>Take controls</button>
  </main>,
}));
const path = `/endocrine-metabolic/scenario/${SCENARIO.metadata.id}`;
const service = { sitekey: 'test-key', action: 'scenario-report', maintainer: 'Open Sim Lab maintainers',
  privacy_url: 'https://opensimlab.com/privacy#problem-reports' };

describe('Perioperative diabetes reports through the shared centered form and exact-version Worker validator', () => {
  let container: HTMLDivElement; let root: Root;
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    if (input === '/api/reports/config' && !init?.body) return Response.json(service);
    if (input === '/api/reports' && init?.method === 'POST') return new Response(null, { status: 202 });
    throw new Error('Unexpected network request in local report test');
  });
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => { storage.set(key, value); },
      removeItem: (key: string) => { storage.delete(key); }, clear: () => storage.clear() });
    localStorage.setItem(ACKNOWLEDGEMENT_KEY, 'true');
    history.replaceState({}, '', `${path}?seed=4927&assignment=private-assignment-label`);
    const engine = new AnesthesiaEngine({ scenario: SCENARIO, seed: 4927, practiceRegion: 'US' });
    harness.actions = Array.from({ length: 24 }, (_, tick) => ({ tick, type: 'perioperative-diabetes-response', payload: { action: 'reassess' } }));
    const frames = harness.actions.map((action) => { engine.apply(action); return engine.step(); });
    const frame = frames.at(-1)!; const perioperativeDiabetes = frame.equipment.resuscitation.perioperativeDiabetes!;
    const privateState = { ...frame.state, glucoseMgDl: 999, ketonesMmolL: 9, cgmGlucoseMgDl: 999, latentBranch: 9 };
    const privateSnapshot = { ...perioperativeDiabetes, choiceFeedback: 'private-value', alertness: 'private-value',
      actualGlucoseMgDl: 999, actualKetonesMmolL: 9, cgmGlucoseMgDl: 999, branch: 'private-branch',
      observation: { ...perioperativeDiabetes.observation!, alertness: 'private-value', hiddenGlucoseMgDl: 999 } };
    harness.build.mockReset().mockImplementation(() => ({ actions: harness.actions }));
    const update = (values: Partial<SessionState>) => { harness.session = { ...harness.session, ...values }; };
    harness.session = {
      phase: 'briefing', ready: true, error: null, tick: 24, elapsed: '00:00:02', transport: 'paused', speed: 1,
      catchUpNotice: false, rehearsalBranch: null, state: privateState, concentrations: [], attribution: [],
      alarms: [], waveformBlocks: [], warnings: [], history: [{ tick: 24, state: frame.state, concentrations: [] }],
      log: frames.flatMap(({ events }) => events.map((event) => ({ ...event, message: 'private log prose' }))),
      unreadLog: false, guidance: 'guided', equipment: { ...frame.equipment, resuscitation: { ...frame.equipment.resuscitation, perioperativeDiabetes: privateSnapshot } },
      begin: vi.fn(), play: vi.fn(() => update({ phase: 'running', transport: 'running' })),
      pause: vi.fn(() => update({ transport: 'paused' })), singleStep: vi.fn(),
      setSpeed: vi.fn((speed) => update({ speed })), resetSession: vi.fn(() => update({ phase: 'briefing', tick: 0, transport: 'paused' })),
      rehearseFromDecisionPoint: vi.fn((pointId, decisionTick) => update({ phase: 'running', transport: 'paused', tick: decisionTick,
        rehearsalBranch: { pointId, decisionTick, parentTicks: 24 } })),
      act: vi.fn(), frame: vi.fn(), markLogRead: vi.fn(), setGuidance: vi.fn(),
      end: vi.fn(() => update({ phase: 'ended', transport: 'paused' })), exportTranscript: vi.fn(), resumeAfterWorkerLoss: vi.fn(), markPausePoint: vi.fn(), openAtBookmark: vi.fn(),
    };
    fetchMock.mockClear(); vi.stubGlobal('fetch', fetchMock);
    window.turnstile = { render: (_host, options) => { (options.callback as (token: string) => void)('local-test-token'); return 'local-widget'; },
      remove: vi.fn(), reset: vi.fn() };
    container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount()); container.remove(); delete window.turnstile;
    localStorage.clear(); vi.unstubAllGlobals(); vi.restoreAllMocks();
  });
  const render = async () => { await act(async () => { root.render(<EndocrineMetabolicRoute path={path} />); }); await settleRoute(container); };
  const button = (label: string) => [...container.querySelectorAll('button')].find((entry) => entry.textContent === label)!;
  const click = async (target: HTMLElement) => { expect(target).toBeTruthy(); await act(async () => { target.click(); }); };
  const openReport = async () => {
    await click(container.querySelector<HTMLButtonElement>('button[aria-label="Help us improve this"]')!);
    expect(container.querySelector('[role="dialog"][aria-modal="true"]')).not.toBeNull();
    expect(container.querySelector<HTMLTextAreaElement>('#problem-report-note')!.maxLength).toBe(160);
    expect(container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked).toBe(false);
    expect(container.querySelector('.problem-report__context-preview')).toBeNull();
  };
  const selectCategory = async () => {
    const select = container.querySelector<HTMLSelectElement>('#problem-report-category')!;
    await act(async () => { select.value = 'tutor-debrief'; select.dispatchEvent(new Event('change', { bubbles: true })); });
  };
  const typeText = async (element: HTMLTextAreaElement, value: string) => {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(element, value);
      element.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };
  const lastPayload = () => JSON.parse(String(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST').at(-1)![1]!.body)) as ScenarioReportRequest;
  const expectIdentity = (payload: ScenarioReportRequest, surface: ScenarioReportRequest['surface']) => {
    expect(payload).toMatchObject({ module_id: 'endocrine-metabolic', scenario_id: SCENARIO.metadata.id,
      content_version: '0.1.0', app_version: APP_VERSION, engine_version: ENGINE_VERSION,
      surface, canonical_url: `https://opensimlab.com${path}`, category: 'tutor-debrief', turnstile_token: 'local-test-token' });
    expect(validateReportPayload(payload)).toMatchObject({ ok: true });
    expect(validateReportPayload({ ...payload, content_version: '0.1.1' }).ok).toBe(false);
    expect(validateReportPayload({ ...payload, source_manifest_hash: 'sha256:' + '0'.repeat(64) }).ok).toBe(false);
    expect(JSON.stringify(payload)).not.toMatch(/private-assignment-label|private-value|private log prose|private debrief account/);
  };

  it.each(['briefing', 'running', 'ended'] as const)('reports %s with no implicit context and a 160-character limit', async (phase) => {
    harness.session = { ...harness.session, phase, transport: phase === 'running' ? 'running' : 'paused' };
    await render(); expect(fetchMock).not.toHaveBeenCalled();
    if (phase === 'ended') await typeText(container.querySelector<HTMLTextAreaElement>('#reactions-account')!, 'private debrief account');
    await openReport(); await selectCategory();
    await typeText(container.querySelector<HTMLTextAreaElement>('#problem-report-note')!, 'x'.repeat(161));
    await click(button('Send report'));
    const payload = lastPayload(); expectIdentity(payload, phase === 'briefing' ? 'prebrief' : phase === 'ended' ? 'debrief' : 'live');
    expect(payload.note).toHaveLength(160); expect(payload.recent_context).toBeNull(); expect(payload.simulated_tick).toBe(24);
    expect(validateReportPayload({ ...payload, note: 'x'.repeat(161) }).ok).toBe(false);
    await click(button('Done')); expect(harness.session.pause).toHaveBeenCalledTimes(phase === 'running' ? 1 : 0);
    expect(harness.session.play).toHaveBeenCalledTimes(phase === 'running' ? 1 : 0); expect(harness.session.act).not.toHaveBeenCalled();
  });

  it('reports limitations and source surfaces without starting practice or collecting context', async () => {
    await render(); await click(button('Help us improve these limitations'));
    await selectCategory(); await click(button('Send report')); expectIdentity(lastPayload(), 'limitation');
    expect(lastPayload().recent_context).toBeNull(); await click(button('Done'));
    harness.session = { ...harness.session, phase: 'running' }; await render();
    await click(button('Report this source')); await selectCategory(); await click(button('Send report'));
    expectIdentity(lastPayload(), 'source'); expect(lastPayload().recent_context).toBeNull(); await click(button('Done'));
    expect(harness.build).not.toHaveBeenCalled(); expect(harness.session.play).not.toHaveBeenCalled();
  });

  it('collects only explicit observed equipment fields, seven live vitals, and the last 20 proven actions after opt-in', async () => {
    await render(); await click(button('Watch a worked example')); expect(harness.session.speed).toBe(60);
    vi.mocked(harness.session.play).mockClear(); harness.build.mockClear();
    await openReport(); expect(harness.build).not.toHaveBeenCalled();
    await click(container.querySelector<HTMLInputElement>('input[type="checkbox"]')!); expect(harness.build).toHaveBeenCalledOnce();
    await selectCategory(); await click(button('Send report')); const payload = lastPayload(); expectIdentity(payload, 'live');
    const context = payload.recent_context!; expect(context.actions).toHaveLength(20); expect(context.actions[0]?.tick).toBe(4);
    expect(context.actions.every(({ outcome, payload: selected }) => outcome === 'accepted' && selected.action === 'reassess')).toBe(true);
    expect(Object.keys(context.snapshot.patient)).toHaveLength(7); expect(Object.keys(context.snapshot.equipment)).toHaveLength(24);
    expect(context.snapshot.equipment).toMatchObject({ 'resuscitation.perioperativeDiabetes.observation.atTick': 23,
      'resuscitation.perioperativeDiabetes.observation.glucoseMgDl': 180,
      'resuscitation.perioperativeDiabetes.observation.ketonesMmolL': 0.6 });
    expect(JSON.stringify(context)).not.toMatch(/actualGlucose|actualKetones|hiddenGlucose|cgmGlucose|latentBranch|branch|alertness|choiceFeedback|DueInSeconds|fio2|etco2|paco2/);
    await click(button('Done')); expect(harness.session.transport).toBe('paused'); expect(harness.session.play).not.toHaveBeenCalled();
    await openReport(); await click(button('Cancel')); expect(harness.session.play).not.toHaveBeenCalled();
  });

  it('keeps glucose-only and full observations separately timestamped without exposing automatic checkpoints', () => {
    const engine = new AnesthesiaEngine({ scenario: SCENARIO, seed: 4927, practiceRegion: 'US' });
    engine.apply({ tick: 0, type: 'perioperative-diabetes-response', payload: { action: 'restore-insulin' } });
    let frame = engine.step();
    const initial = collectReportEquipmentContext(frame.equipment);
    expect(initial['resuscitation.perioperativeDiabetes.observation']).toBeNull();
    expect(initial['resuscitation.perioperativeDiabetes.glucoseObservation']).toBeNull();
    expect(Object.keys(initial)).toHaveLength(14);
    expect(Object.keys(initial).some((key) => /MgDl|MmolL/.test(key))).toBe(false);
    engine.apply({ tick: frame.tick, type: 'perioperative-diabetes-response', payload: { action: 'check-glucose' } });
    frame = engine.step();
    const glucoseOnly = collectReportEquipmentContext(frame.equipment);
    expect(glucoseOnly['resuscitation.perioperativeDiabetes.glucoseObservation.atTick']).toBe(1);
    expect(glucoseOnly['resuscitation.perioperativeDiabetes.observation']).toBeNull();
    expect(Object.keys(glucoseOnly).some((key) => /ketones/.test(key))).toBe(false);
    engine.apply({ tick: frame.tick, type: 'perioperative-diabetes-response', payload: { action: 'reassess' } });
    frame = engine.step();
    const historical = collectReportEquipmentContext(frame.equipment);
    expect(historical['resuscitation.perioperativeDiabetes.observation.atTick']).toBe(2);
    expect(historical['resuscitation.perioperativeDiabetes.glucoseObservation.atTick']).toBe(2);
    for (let tick = frame.tick; tick <= PERIOPERATIVE_DIABETES_EARLY_TICKS; tick += 1) frame = engine.step();
    expect(collectReportEquipmentContext(frame.equipment)).toEqual(historical);
    engine.apply({ tick: frame.tick, type: 'perioperative-diabetes-response', payload: { action: 'check-glucose' } });
    frame = engine.step();
    const earlyGlucose = collectReportEquipmentContext(frame.equipment);
    expect(earlyGlucose['resuscitation.perioperativeDiabetes.glucoseObservation.glucoseMgDl']).toBe(162);
    expect(earlyGlucose['resuscitation.perioperativeDiabetes.glucoseObservation.atTick']).toBeGreaterThan(2);
    expect(earlyGlucose['resuscitation.perioperativeDiabetes.observation.atTick']).toBe(2);
    expect(earlyGlucose['resuscitation.perioperativeDiabetes.observation.ketonesMmolL']).toBe(0.6);
    for (let tick = frame.tick; tick <= PERIOPERATIVE_DIABETES_RESPONSE_TICKS; tick += 1) frame = engine.step();
    expect(collectReportEquipmentContext(frame.equipment)).toEqual(earlyGlucose);
    engine.apply({ tick: frame.tick, type: 'perioperative-diabetes-response', payload: { action: 'reassess' } });
    frame = engine.step();
    const complete = collectReportEquipmentContext(frame.equipment);
    expect(Object.keys(complete)).toHaveLength(24);
    expect(complete['resuscitation.perioperativeDiabetes.observation.glucoseMgDl']).toBe(144);
    expect(complete['resuscitation.perioperativeDiabetes.observation.ketonesMmolL']).toBe(0.3);
    expect(complete['resuscitation.perioperativeDiabetes.observation.atTick']).toBe(
      complete['resuscitation.perioperativeDiabetes.glucoseObservation.atTick']);
    expect(complete['resuscitation.perioperativeDiabetes.observation.atTick']).toBeGreaterThan(
      Number(earlyGlucose['resuscitation.perioperativeDiabetes.glucoseObservation.atTick']));
    expect(complete['resuscitation.perioperativeDiabetes.glucoseObservation']).toBeUndefined();
    expect(complete['resuscitation.perioperativeDiabetes.glucoseObservation.glucoseMgDl']).toBe(144);
  });

  it.each([false, true])('attributes observation, insulin restoration, and refused shortcuts independently at one paused tick (reversed: %s)', async (reversed) => {
    const choices = ['check-glucose', 'omit-insulin', 'restore-insulin', 'cgm-only', 'clear-surgery'];
    if (reversed) choices.reverse();
    const engine = new AnesthesiaEngine({ scenario: SCENARIO, seed: 4927, practiceRegion: 'US' });
    harness.actions = choices.map((action) => ({ tick: 0, type: 'perioperative-diabetes-response', payload: { action } }));
    for (const action of harness.actions) engine.apply(action);
    const frame = engine.step();
    harness.session = { ...harness.session, phase: 'running', tick: frame.tick, state: frame.state,
      equipment: frame.equipment, log: frame.events };
    await render(); await openReport(); await click(container.querySelector<HTMLInputElement>('input[type="checkbox"]')!);
    await selectCategory(); await click(button('Send report')); const payload = lastPayload(); expectIdentity(payload, 'live');
    const expected = choices.map((action) => ({
      tick: 0, type: 'perioperative-diabetes-response', payload: { action },
      outcome: ['omit-insulin', 'cgm-only', 'clear-surgery'].includes(action) ? 'refused' : 'accepted',
    }));
    expect(payload.recent_context!.actions).toEqual(expected);
    expect(harness.session.act).not.toHaveBeenCalled();
  });

  it('omits pending and replay-cleared outcomes and never falls back to generic equipment while a snapshot is missing', async () => {
    harness.session = { ...harness.session, phase: 'running', log: [],
      equipment: { ...harness.session.equipment!, resuscitation: { ...harness.session.equipment!.resuscitation, perioperativeDiabetes: undefined } },
      rehearsalBranch: { pointId: 'perioperative-diabetes-first-response', decisionTick: 1, parentTicks: 24 } };
    await render(); await openReport(); await click(container.querySelector<HTMLInputElement>('input[type="checkbox"]')!);
    await selectCategory(); await click(button('Send report')); const payload = lastPayload(); expectIdentity(payload, 'live');
    expect(payload.recent_context!.actions).toEqual([]); expect(payload.recent_context!.snapshot.equipment).toEqual({});
    expect(Object.keys(payload.recent_context!.snapshot.patient)).toHaveLength(7);
    await click(button('Done')); expect(harness.session.play).not.toHaveBeenCalled();
  });

  it('restores ordinary 1x practice after resetting an example without retaining report consent', async () => {
    await render(); await click(button('Watch a worked example')); await openReport();
    await click(container.querySelector<HTMLInputElement>('input[type="checkbox"]')!); await click(button('Cancel'));
    harness.session.resetSession(); await render(); await click(button('Start the scenario')); await render();
    expect(harness.session.speed).toBe(1); expect(container.querySelector('[data-demonstrating="false"]')).not.toBeNull();
    await openReport(); expect(container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked).toBe(false);
  });
});
