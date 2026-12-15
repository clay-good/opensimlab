/**
 * The Why panel's explanation source, per fidelity class (knowledge-layer → the Why panel across
 * fidelity classes). Every lesson in the catalogue resolves through `whySource` to exactly one
 * source, of the class the completion catalogue publishes for it, and that source has something
 * to say wherever the panel would show it.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FACILITATED_SCENARIOS } from '@platform/facilitation/scenario-catalog';
import { MODULES } from '@platform/modules/registry';
import { AnesthesiaEngine } from '@anesthesia/engine';
import { FIELDS } from '@anesthesia/physiology';
import { transitionRecord } from '@anesthesia/ui/transition-record';
import { fidelityClassOf, whySource } from '@anesthesia/ui/why-source';

const published = new Map<string, string>();
for (const module of MODULES.filter((candidate) => candidate.status === 'available')) {
  const audit = JSON.parse(readFileSync(`public/catalog/${module.id}-completion-audit.json`, 'utf8')) as {
    scenarios: { scenarioId: string; fidelityClass: string }[];
  };
  for (const record of audit.scenarios) published.set(`${module.id}:${record.scenarioId}`, record.fidelityClass);
}

const resolved = FACILITATED_SCENARIOS.map(({ moduleRoute, scenario }) => ({
  moduleRoute, scenario,
  source: whySource({ fidelityClass: fidelityClassOf(moduleRoute), scenario, log: [], attribution: [] }),
}));

describe('the Why panel source for every lesson in the catalogue', () => {
  it('covers the whole catalogue', () => {
    const declared = MODULES.filter((module) => module.status === 'available')
      .reduce((sum, module) => sum + module.scenarioCount, 0);
    expect(resolved).toHaveLength(declared);
    expect(resolved.length).toBeGreaterThanOrEqual(256);
  });

  it('picks the fidelity class the completion catalogue publishes for each lesson', () => {
    const disagreements = resolved
      .filter(({ moduleRoute, scenario }) => published.get(`${moduleRoute}:${scenario.metadata.id}`) !== fidelityClassOf(moduleRoute))
      .map(({ moduleRoute, scenario }) => `${moduleRoute}:${scenario.metadata.id}`);
    expect(disagreements).toEqual([]);
  });

  it('resolves each lesson to the one source of its class, and no lesson declares a source its class ignores', () => {
    for (const { moduleRoute, scenario, source } of resolved) {
      expect(source.fidelityClass, scenario.metadata.id).toBe(fidelityClassOf(moduleRoute));
      // A closed-loop lesson's transition table would never be shown, so it may not have one.
      if (source.fidelityClass === 'closed_loop_physiology') expect(scenario.stateTransitions, scenario.metadata.id).toBeUndefined();
    }
    const count = (fidelityClass: string) => resolved.filter(({ source }) => source.fidelityClass === fidelityClass).length;
    expect(count('closed_loop_physiology')).toBe(39);
    expect(count('state_transition')).toBe(217);
  });

  it('has no branching encounter in the catalogue, and refuses to explain one from nothing', () => {
    // When the first one arrives it needs a branch table to read from; this pin says so.
    expect(resolved.filter(({ source }) => source.fidelityClass === 'branching_encounter')).toEqual([]);
    const { scenario } = resolved[0]!;
    expect(() => whySource({ fidelityClass: 'branching_encounter', scenario, log: [], attribution: [] }))
      .toThrow(/no branch table/);
  });

  it('refuses a state-transition lesson without a table rather than showing nothing', () => {
    const { scenario } = resolved.find(({ source }) => source.fidelityClass === 'closed_loop_physiology')!;
    expect(() => whySource({ fidelityClass: 'state_transition', scenario, log: [], attribution: [] }))
      .toThrow(/no transition table/);
  });

  it('gives every state-transition state a name, a cause and an authority wherever the panel shows one', () => {
    const empty: string[] = [];
    for (const { moduleRoute, scenario } of resolved.filter(({ source }) => source.fidelityClass === 'state_transition')) {
      const table = scenario.stateTransitions!;
      const records = [transitionRecord(table, [], scenario.metadata.objectives), ...table.transitions.map((row) => transitionRecord(
        table, [{ tick: 60, severity: 'info', category: 'lesson', message: 'Logged.', eventId: `${row.eventId}-60` }], scenario.metadata.objectives,
      ))];
      for (const record of records) {
        const where = `${moduleRoute}:${scenario.metadata.id}:${record.state}`;
        if (!record.state.trim()) empty.push(`${where} has no state`);
        if (!record.teachingConvention && !record.sourceLocator?.trim()) empty.push(`${where} has no authority`);
        if (record.previous !== undefined && !record.trigger?.trim()) empty.push(`${where} has no trigger`);
      }
    }
    expect(empty).toEqual([]);
  });

  it('gives every ranked contributor a closed-loop lesson shows a label and a share', () => {
    const empty: string[] = [];
    let ranked = 0;
    for (const { scenario } of resolved.filter(({ source }) => source.fidelityClass === 'closed_loop_physiology')) {
      const engine = new AnesthesiaEngine({ scenario, seed: 1, practiceRegion: 'US' });
      for (let tick = 0; tick < 300; tick += 1) {
        // A closed-loop source is the engine's attribution as it stands, so the frame is what it ranks.
        for (const entry of engine.step().attribution) {
          if (!(entry.variable in FIELDS)) empty.push(`${scenario.metadata.id} explains ${entry.variable}, which has no tile`);
          for (const term of entry.terms) {
            ranked += 1;
            if (!term.label.trim()) empty.push(`${scenario.metadata.id}: ${term.termId} has no label`);
            if (!(term.share > 0 && term.share <= 1)) empty.push(`${scenario.metadata.id}: ${term.termId} has share ${term.share}`);
          }
        }
      }
    }
    expect(ranked).toBeGreaterThan(0);
    expect([...new Set(empty)]).toEqual([]);
  }, 60_000);
});
