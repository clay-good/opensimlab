/**
 * The labs a blind draw may hand out (deliberate-practice-loop → blind draw). The rule lives in
 * `src/modules/anesthesia/catalog/recognition-labs.ts`; this pins what it gives today in both
 * directions, so a lab that starts naming itself (or stops) is noticed rather than silently moved.
 */
import { describe, expect, it } from 'vitest';
import { FACILITATED_SCENARIOS } from '@platform/facilitation/scenario-catalog';
import { isRecognitionLab, namingWords } from '@anesthesia/catalog/recognition-labs';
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

const TRAYS: Readonly<Record<string, readonly LessonTray[]>> = {
  anesthesia: ANESTHESIA_TRAYS, cardiology: CARDIOLOGY_TRAYS, 'critical-care': CRITICAL_CARE_TRAYS,
  'emergency-medicine': EMERGENCY_MEDICINE_TRAYS, 'endocrine-metabolic': ENDOCRINE_METABOLIC_TRAYS,
  'infectious-disease': INFECTIOUS_DISEASE_TRAYS, 'medical-surgical-nursing': MEDICAL_SURGICAL_NURSING_TRAYS,
  neonatology: NEONATOLOGY_TRAYS, neurology: NEUROLOGY_TRAYS, obstetrics: OBSTETRICS_TRAYS, oncology: ONCOLOGY_TRAYS,
  pediatrics: PEDIATRICS_TRAYS, 'renal-electrolyte': RENAL_ELECTROLYTE_TRAYS,
  'respiratory-medicine': RESPIRATORY_MEDICINE_TRAYS, 'surgery-trauma': SURGERY_TRAUMA_TRAYS, toxicology: TOXICOLOGY_TRAYS,
};

/** What the rule gives on December 13, 2026. */
const DRAWABLE = [
  'anesthesia:routine-induction', 'anesthesia:rapid-desaturation', 'anesthesia:hypotension-after-induction',
  'anesthesia:bronchospasm', 'anesthesia:unexpected-intraoperative-hemorrhage', 'anesthesia:rapid-sequence-induction',
  'anesthesia:awareness-under-paralysis', 'anesthesia:emergence-with-residual-blockade',
  'anesthesia:opioid-induced-ventilatory-impairment', 'anesthesia:hypothermia-and-rewarming',
];

describe('the labs a blind draw may hand out', () => {
  it('covers every module', () => {
    expect(Object.keys(TRAYS).sort()).toEqual([...new Set(FACILITATED_SCENARIOS.map((entry) => entry.moduleRoute))].sort());
  });

  it('is exactly the pinned set', () => {
    const drawable = FACILITATED_SCENARIOS
      .filter(({ moduleRoute, scenario }) => isRecognitionLab(scenario, TRAYS[moduleRoute]!))
      .map(({ moduleRoute, scenario }) => `${moduleRoute}:${scenario.metadata.id}`);
    expect(drawable.sort()).toEqual([...DRAWABLE].sort());
  });

  it('leaves out a lab whose own narration names it, and one a tray serves', () => {
    const anaphylaxis = FACILITATED_SCENARIOS.find(({ scenario }) => scenario.metadata.id === 'perioperative-anaphylaxis-after-antibiotic')!;
    expect(isRecognitionLab(anaphylaxis.scenario, ANESTHESIA_TRAYS)).toBe(false);
    const stemi = FACILITATED_SCENARIOS.find(({ moduleRoute, scenario }) => moduleRoute === 'emergency-medicine' && scenario.metadata.id === 'stemi')!;
    expect(EMERGENCY_MEDICINE_TRAYS.some((tray) => tray.supports(stemi.scenario))).toBe(true);
    expect(isRecognitionLab(stemi.scenario, EMERGENCY_MEDICINE_TRAYS)).toBe(false);
  });

  it('does not count a general title word as naming', () => {
    expect(namingWords('Rapid desaturation in an obese patient during induction')).not.toContain('patient');
    expect(namingWords('Rapid desaturation in an obese patient during induction')).toContain('desaturation');
  });
});
