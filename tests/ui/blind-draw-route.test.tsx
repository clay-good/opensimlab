/**
 * @vitest-environment jsdom
 * @vitest-environment-options {"url":"https://opensimlab.com/"}
 *
 * The blind draw as a learner meets it (deliberate-practice-loop → A blind draw withholds what
 * the learner would otherwise know). The real module routes render the draw's briefing; the
 * session and the cockpit are mocked, so no worker or engine runs.
 *
 * For every lesson in every module, a seed that draws it is found and the briefing rendered, and
 * nothing that would name the lesson may reach the page text, an accessible name, the document
 * title or the URL: not its title or the distinctive words of it, its id, the patient's working
 * diagnosis or procedure, or an objective. The module's own name is shown, because a one-module
 * pool is the learner's own choice of module.
 */
import { act, type ComponentType } from 'react';
import { settleRoute } from './settle-route';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionState } from '@platform/session/session-store';
import { ACKNOWLEDGEMENT_KEY } from '@platform/safety/not-for-clinical-use';
import { FACILITATED_SCENARIOS } from '@platform/facilitation/scenario-catalog';
import { blindDraw } from '@anesthesia/catalog/blind-draw';
import type { Scenario } from '@anesthesia/engine';
import { readDrawSeed } from '@routes/AnesthesiaRoute';
import { AnesthesiaRoute } from '@routes/modules/anesthesia';
import { CardiologyRoute } from '@routes/modules/cardiology';
import { CriticalCareRoute } from '@routes/modules/critical-care';
import { EmergencyMedicineRoute } from '@routes/modules/emergency-medicine';
import { EndocrineMetabolicRoute } from '@routes/modules/endocrine-metabolic';
import { InfectiousDiseaseRoute } from '@routes/modules/infectious-disease';
import { MedicalSurgicalNursingRoute } from '@routes/modules/medical-surgical-nursing';
import { NeonatologyRoute } from '@routes/modules/neonatology';
import { NeurologyRoute } from '@routes/modules/neurology';
import { ObstetricsRoute } from '@routes/modules/obstetrics';
import { OncologyRoute } from '@routes/modules/oncology';
import { PediatricsRoute } from '@routes/modules/pediatrics';
import { RenalElectrolyteRoute } from '@routes/modules/renal-electrolyte';
import { RespiratoryMedicineRoute } from '@routes/modules/respiratory-medicine';
import { SurgeryTraumaRoute } from '@routes/modules/surgery-trauma';
import { ToxicologyRoute } from '@routes/modules/toxicology';
import { isRecognitionLab } from '@anesthesia/catalog/recognition-labs';
import type { LessonTray } from '@anesthesia/ui/lesson-tray';
import { ANESTHESIA_TRAYS } from '@anesthesia/trays';
import { CARDIOLOGY_TRAYS } from '../../src/modules/cardiology/trays';
import { CRITICAL_CARE_TRAYS } from '../../src/modules/critical-care/trays';
import { EMERGENCY_MEDICINE_TRAYS } from '../../src/modules/emergency-medicine/trays';
import { ENDOCRINE_METABOLIC_TRAYS } from '../../src/modules/endocrine-metabolic/trays';
import { INFECTIOUS_DISEASE_TRAYS } from '../../src/modules/infectious-disease/trays';
import { MEDICAL_SURGICAL_NURSING_TRAYS } from '../../src/modules/medical-surgical-nursing/trays';
import { NEONATOLOGY_TRAYS } from '../../src/modules/neonatology/trays';
import { NEUROLOGY_TRAYS } from '../../src/modules/neurology/trays';
import { OBSTETRICS_TRAYS } from '../../src/modules/obstetrics/trays';
import { ONCOLOGY_TRAYS } from '../../src/modules/oncology/trays';
import { PEDIATRICS_TRAYS } from '../../src/modules/pediatrics/trays';
import { RENAL_ELECTROLYTE_TRAYS } from '../../src/modules/renal-electrolyte/trays';
import { RESPIRATORY_MEDICINE_TRAYS } from '../../src/modules/respiratory-medicine/trays';
import { SURGERY_TRAUMA_TRAYS } from '../../src/modules/surgery-trauma/trays';
import { TOXICOLOGY_TRAYS } from '../../src/modules/toxicology/trays';

const harness = vi.hoisted(() => ({ session: null as unknown as SessionState, cockpit: vi.fn() }));
vi.mock('@platform/session/session-store', () => ({
  useSession: () => harness.session, sessionInternals: () => ({ recorder: null }),
}));
vi.mock('@anesthesia/ui/Cockpit', () => ({
  Cockpit: (props: { withheld?: boolean }) => {
    harness.cockpit(props);
    return <main data-testid="route-cockpit" data-withheld={String(props.withheld)} />;
  },
}));

const ROUTES: Readonly<Record<string, ComponentType<{ path: string }>>> = {
  anesthesia: AnesthesiaRoute, cardiology: CardiologyRoute, 'critical-care': CriticalCareRoute,
  'emergency-medicine': EmergencyMedicineRoute, 'endocrine-metabolic': EndocrineMetabolicRoute,
  'infectious-disease': InfectiousDiseaseRoute, 'medical-surgical-nursing': MedicalSurgicalNursingRoute,
  neonatology: NeonatologyRoute, neurology: NeurologyRoute, obstetrics: ObstetricsRoute, oncology: OncologyRoute,
  pediatrics: PediatricsRoute, 'renal-electrolyte': RenalElectrolyteRoute,
  'respiratory-medicine': RespiratoryMedicineRoute, 'surgery-trauma': SurgeryTraumaRoute, toxicology: ToxicologyRoute,
};

const TRAYS: Readonly<Record<string, readonly LessonTray[]>> = {
  'anesthesia': ANESTHESIA_TRAYS,
  'cardiology': CARDIOLOGY_TRAYS,
  'critical-care': CRITICAL_CARE_TRAYS,
  'emergency-medicine': EMERGENCY_MEDICINE_TRAYS,
  'endocrine-metabolic': ENDOCRINE_METABOLIC_TRAYS,
  'infectious-disease': INFECTIOUS_DISEASE_TRAYS,
  'medical-surgical-nursing': MEDICAL_SURGICAL_NURSING_TRAYS,
  'neonatology': NEONATOLOGY_TRAYS,
  'neurology': NEUROLOGY_TRAYS,
  'obstetrics': OBSTETRICS_TRAYS,
  'oncology': ONCOLOGY_TRAYS,
  'pediatrics': PEDIATRICS_TRAYS,
  'renal-electrolyte': RENAL_ELECTROLYTE_TRAYS,
  'respiratory-medicine': RESPIRATORY_MEDICINE_TRAYS,
  'surgery-trauma': SURGERY_TRAUMA_TRAYS,
  'toxicology': TOXICOLOGY_TRAYS,
};

const MODULE_IDS = [...new Set(FACILITATED_SCENARIOS.map((entry) => entry.moduleRoute))];
const lessonsOf = (moduleId: string) => FACILITATED_SCENARIOS
  .filter((entry) => entry.moduleRoute === moduleId).map((entry) => entry.scenario);
/** The labs the draw may hand out: those whose controls and narration never name them. */
const drawableOf = (moduleId: string) => lessonsOf(moduleId).filter((scenario) => isRecognitionLab(scenario, TRAYS[moduleId]!));

/** A seed that draws `target` from its module with nothing practised yet. */
function seedFor(moduleId: string, target: Scenario): number {
  const pool = drawableOf(moduleId).map((scenario) => ({ moduleId, scenario }));
  for (let seed = 1; seed < 100_000; seed += 1) {
    if (blindDraw(pool, seed, [])?.entry.scenario === target) return seed;
  }
  throw new Error(`No seed draws ${moduleId}:${target.metadata.id}`);
}

/** Words of five letters or more that a lesson's own title uses and the draw's fixed prose does not. */
function titleWords(title: string, fixedProse: string): string[] {
  const fixed = new Set(fixedProse.toLowerCase().match(/[a-z]{5,}/g) ?? []);
  return [...new Set(title.toLowerCase().match(/[a-z]{5,}/g) ?? [])].filter((word) => !fixed.has(word));
}

/** Everything a learner, or a screen reader, can perceive of the page. */
function perceivable(root: HTMLElement): string {
  const names = [...root.querySelectorAll('[aria-label], [title], [alt]')]
    .flatMap((element) => ['aria-label', 'title', 'alt'].map((name) => element.getAttribute(name) ?? ''));
  return [root.textContent ?? '', ...names, document.title, location.href].join('\n');
}

const update = (values: Partial<SessionState>) => { harness.session = { ...harness.session, ...values }; };

describe('a blind draw from a module catalogue', () => {
  let container: HTMLDivElement; let root: Root;
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => { storage.set(key, value); },
      removeItem: (key: string) => { storage.delete(key); }, clear: () => storage.clear() });
    localStorage.setItem(ACKNOWLEDGEMENT_KEY, 'true');
    harness.cockpit.mockReset();
    harness.session = {
      phase: 'idle', ready: false, error: null, tick: 0, elapsed: '00:00:00', transport: 'idle', speed: 1,
      catchUpNotice: false, rehearsalBranch: null, state: null, concentrations: [], attribution: [],
      alarms: [], waveformBlocks: [], warnings: [], history: [], log: [], unreadLog: false, guidance: 'guided', equipment: null,
      begin: vi.fn(() => update({ phase: 'briefing' })), play: vi.fn(() => update({ phase: 'running', transport: 'running' })),
      pause: vi.fn(), singleStep: vi.fn(), setSpeed: vi.fn(), resetSession: vi.fn(), rehearseFromDecisionPoint: vi.fn(),
      act: vi.fn(), frame: vi.fn(), markLogRead: vi.fn(), setGuidance: vi.fn(), end: vi.fn(), exportTranscript: vi.fn(),
      resumeAfterWorkerLoss: vi.fn(), markPausePoint: vi.fn(), openAtBookmark: vi.fn(),
    };
    container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  });
  afterEach(() => { act(() => root.unmount()); container.remove(); vi.unstubAllGlobals(); });

  const render = async (moduleId: string, search: string) => {
    const Route = ROUTES[moduleId]!;
    history.replaceState({}, '', `/${moduleId}${search}`);
    document.title = 'Open Sim Lab';
    // Keyed by the link, so each render is a fresh visit rather than the last one's state.
    act(() => root.render(<Route key={search} path={`/${moduleId}`} />));
    await settleRoute(container);
  };

  it('covers every module that ships lessons', () => {
    expect(MODULE_IDS.sort()).toEqual(Object.keys(ROUTES).sort());
  });

  it('reads a reproducible seed from the link, and makes one for a bare link', () => {
    expect(readDrawSeed('?draw=4242')).toBe(4242);
    expect(readDrawSeed('')).toBeNull();
    expect(readDrawSeed('?seed=3')).toBeNull();
    expect(Number.isInteger(readDrawSeed('?draw'))).toBe(true);
    expect(Number.isInteger(readDrawSeed('?draw=pericardial-tamponade'))).toBe(true);
  });

  for (const moduleId of Object.keys(ROUTES)) {
    it(`names none of ${moduleId}'s drawable labs before the start, or says there are none`, async () => {
      const lessons = drawableOf(moduleId);
      await render(moduleId, '?draw=1');
      if (lessons.length === 0) {
        expect(container.textContent).toContain('No lab in this module can be drawn blind yet.');
        expect([...container.querySelectorAll('button')].some((button) => button.textContent === 'Start the drawn lesson')).toBe(false);
        return;
      }
      expect(container.textContent).toContain(`Drawn from ${lessons.length} of the ${lessonsOf(moduleId).length} labs`);
      const fixedProse = perceivable(container);
      for (const scenario of lessons) {
        const seed = seedFor(moduleId, scenario);
        await render(moduleId, `?draw=${seed}`);
        const page = perceivable(container);
        const lower = page.toLowerCase();
        const leaked = [
          scenario.metadata.title, scenario.metadata.id, scenario.patient.diagnosis, scenario.patient.procedure,
          ...scenario.metadata.objectives.map((objective) => objective.statement),
        ].filter((value) => lower.includes(value.toLowerCase()));
        const words = titleWords(scenario.metadata.title, fixedProse)
          .filter((word) => new RegExp(`\\b${word}\\b`).test(lower)
            && !(scenario.metadata.contentNote ?? '').toLowerCase().includes(word));
        expect({ lesson: scenario.metadata.id, leaked, words }).toEqual({ lesson: scenario.metadata.id, leaked: [], words: [] });
        expect(page).toContain(`About ${scenario.metadata.estimatedMinutes} simulated minutes.`);
        if (scenario.metadata.contentNote) expect(page).toContain(scenario.metadata.contentNote);
        expect(location.search).toBe(`?draw=${seed}`);
      }
    });
  }

  it('starts the drawn lesson without its briefing, records the draw, and withholds the patient problem', async () => {
    const lessons = drawableOf('anesthesia');
    const target = lessons[3]!;
    const seed = seedFor('anesthesia', target);
    await render('anesthesia', `?draw=${seed}`);
    const start = [...container.querySelectorAll('button')].find((button) => button.textContent === 'Start the drawn lesson')!;
    act(() => start.click());
    expect(harness.session.begin).toHaveBeenCalledTimes(1);
    const [init, , , moduleId, record] = vi.mocked(harness.session.begin).mock.calls[0]!;
    expect(init.scenarioId).toBe(target.metadata.id);
    expect(moduleId).toBe('anesthesia');
    expect(record).toEqual({ seed, pool: lessons.map((scenario) => `anesthesia:${scenario.metadata.id}`).sort(), unseenOnly: true });
    // While the worker loads, the page says only that a drawn lesson is starting.
    act(() => root.render(<AnesthesiaRoute key={`?draw=${seed}`} path="/anesthesia" />));
    expect(container.textContent).toContain('Starting the drawn lesson.');
    expect(container.textContent).not.toContain(target.metadata.title);
    // Ready: it plays at once rather than showing the briefing that names it.
    update({ ready: true });
    act(() => root.render(<AnesthesiaRoute key={`?draw=${seed}`} path="/anesthesia" />));
    expect(harness.session.play).toHaveBeenCalledTimes(1);
    act(() => root.render(<AnesthesiaRoute key={`?draw=${seed}`} path="/anesthesia" />));
    expect(container.querySelector('[data-testid="route-cockpit"]')?.getAttribute('data-withheld')).toBe('true');
    expect(location.search).toBe(`?draw=${seed}`);
  });

  it('draws again without recording the declined lesson, and says when nothing unseen is left', async () => {
    await render('anesthesia', '?draw=7');
    const before = location.search;
    const again = [...container.querySelectorAll('button')].find((button) => button.textContent === 'Draw again')!;
    act(() => again.click());
    expect(location.search).toMatch(/^\?draw=\d+$/);
    expect(location.search).not.toBe(before);
    expect(harness.session.begin).not.toHaveBeenCalled();
    expect(localStorage.getItem('opensimlab.practice-history')).toBeNull();

    const finished = drawableOf('anesthesia').map((scenario) => ({
      schemaVersion: 2, moduleId: 'anesthesia', scenarioId: scenario.metadata.id,
      contentVersion: scenario.metadata.version, goalId: null, completedAt: '2026-11-01T00:00:00.000Z',
      simulatedSeconds: 60, objectives: [{ objectiveId: scenario.metadata.objectives[0]!.id, outcome: 'met' }],
    }));
    return import('@anesthesia/catalog/practice-history').then(async ({ PRACTICE_HISTORY_KEY }) => {
      localStorage.setItem(PRACTICE_HISTORY_KEY, JSON.stringify(finished));
      await render('anesthesia', '?draw=8');
      expect(container.textContent).toContain('You have finished every lab here that can be drawn blind');
      expect([...container.querySelectorAll('button')].some((button) => button.textContent === 'Start the drawn lesson')).toBe(false);
      const toggle = container.querySelector('[role="switch"]') as HTMLButtonElement;
      act(() => toggle.click());
      expect([...container.querySelectorAll('button')].some((button) => button.textContent === 'Start the drawn lesson')).toBe(true);
    });
  });
});
