import { describe, expect, it } from 'vitest';
import { EXPLAINER_FLOOR, KNOWLEDGE_SETS, knowledgeGaps, type KnowledgeSet } from '@platform/knowledge/knowledge-sets';
import { availableModules } from '@platform/modules/registry';
import { EXPLAINERS } from '@anesthesia/content/explainers';
import { EMERGENCY_MEDICINE_EXPLAINERS } from '../../src/modules/emergency-medicine/content/explainers';

describe('module knowledge sets', () => {
  it('declares one per available module, each with what it ships', () => {
    expect(KNOWLEDGE_SETS.map((set) => set.moduleId).sort()).toEqual(availableModules().map((module) => module.id).sort());
    expect(KNOWLEDGE_SETS.find((set) => set.moduleId === 'anesthesia')!.explainers).toBe(EXPLAINERS);
    expect(KNOWLEDGE_SETS.find((set) => set.moduleId === 'emergency-medicine')!.explainers)
      .toBe(EMERGENCY_MEDICINE_EXPLAINERS);
  });

  it('measures the floor, the uncarded agents and any "show me" that leaves its module', () => {
    const gaps = knowledgeGaps();
    expect(gaps.find((gap) => gap.moduleId === 'anesthesia')).toEqual({
      moduleId: 'anesthesia', explainersShort: 0, agentsWithoutCard: [], showMeOutsideModule: [], outOfScope: [] });
    // Every available module has reached the floor, every formulary agent has a
    // card, every "show me" stays home and no text instructs a dose. The gate
    // reports these; this is what fails the build if one of them comes back.
    for (const gap of gaps) {
      expect(gap, gap.moduleId).toEqual({
        moduleId: gap.moduleId, explainersShort: 0, agentsWithoutCard: [], showMeOutsideModule: [], outOfScope: [] });
    }
  });

  it('finds explainer or card text that instructs a dose, wherever it sits', () => {
    const explainer = { id: 'instructs', showMe: { scenarioId: 'routine-induction' },
      simplifies: 'Give 2 mg/kg and wait.' };
    const card = { drugId: 'propofol', watchFor: ['Blood pressure after giving 150 mg.'] };
    const [gap] = knowledgeGaps([{ moduleId: 'anesthesia', explainers: [explainer], cards: [card], whyTemplates: [] }]);
    expect(gap!.outOfScope).toEqual(['instructs', 'propofol']);
    // Describing a dose is not instructing one.
    const describes = { ...explainer, simplifies: 'The card lists 2 mg/kg as the teaching range.' };
    const [clean] = knowledgeGaps([{ moduleId: 'anesthesia', explainers: [describes], cards: [], whyTemplates: [] }]);
    expect(clean!.outOfScope).toEqual([]);
  });

  it('finds a gap when one is introduced', () => {
    const broken: KnowledgeSet = { moduleId: 'anesthesia', explainers: [{ id: 'x', showMe: { scenarioId: 'not-in-anesthesia' } }],
      cards: [], whyTemplates: [] };
    const [gap] = knowledgeGaps([broken]);
    expect(gap!.explainersShort).toBe(EXPLAINER_FLOOR - 1);
    expect(gap!.agentsWithoutCard).toContain('propofol');
    expect(gap!.showMeOutsideModule).toEqual(['x']);
  });
});
