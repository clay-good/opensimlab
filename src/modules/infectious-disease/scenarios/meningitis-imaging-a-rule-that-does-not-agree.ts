/** Meningitis imaging: a rule that does not agree with the rule next door. */

import type { Scenario } from '@anesthesia/scenarios/types';

export const MENINGITIS_IMAGING_A_RULE_THAT_DOES_NOT_AGREE: Scenario = {
  schemaVersion: 1,
  metadata: {
    id: 'meningitis-imaging-a-rule-that-does-not-agree', version: '0.1.0', maturity: 'preview',
    title: 'Meningitis imaging: a rule that does not agree', author: 'Open Sim Lab',
    license: 'CC BY-SA 4.0', estimatedMinutes: 8, difficulty: 'advanced', objectives: [
      { id: 'reconcile-infectious-disease-meningitis-imaging-the-features-and-their-absences', statement: 'Reconcile the triggering features and their absences.', measure: 'Age 68, maintenance immunosuppression after kidney transplantation, and a Glasgow Coma Scale score of 14 were recorded alongside the absence of focal deficit, seizure, papilloedema, pupillary abnormality, and purpura, without learner history, examination, sampling, imaging, or interpretation.' },
      { id: 'recognize-infectious-disease-meningitis-imaging-that-the-rule-sets-disagree', statement: 'Recognize that the published rule sets disagree.', measure: 'Five criteria sets were compared against this one patient: two indicate imaging before lumbar puncture and three do not, with the disagreement resting on whether immunocompromise, age, and a Glasgow Coma Scale of 14 appear on a given list at all.' },
      { id: 'activate-infectious-disease-meningitis-imaging-ownership-without-waiting-on-the-question', statement: 'Activate ownership without waiting on the imaging question.', measure: 'Time-critical infection, neurology, and nursing ownership was activated with monitoring arranged and cultures drawn rather than resulted, and a scan-first default, an antimicrobial delay for the puncture, and two rule-out shortcuts were each refused.' },
      { id: 'review-infectious-disease-meningitis-imaging-boundaries-and-their-certainty', statement: 'Review the boundaries and their certainty.', measure: 'The one-hour antimicrobial target and its very low to low quality evidence, the rule that imaging must not delay treatment, the archived status and 2004 data cutoff of one widely cited criteria set, the failure of C-reactive protein and Gram stain to exclude, and the observational nature of the mortality comparison were all kept explicit.' },
      { id: 'record-infectious-disease-meningitis-imaging-intent-that-does-not-wait', statement: 'Record antimicrobial intent that does not wait.', measure: 'Bounded intent was recorded without selecting an agent, dose, route, combination, or adjunct, and without waiting for the imaging or the puncture; the authored scan then returned showing no contraindication and changed no management.' },
      { id: 'handoff-infectious-disease-meningitis-imaging-what-the-pathway-cost', statement: 'Hand off what the pathway cost.', measure: 'The handoff preserved the recorded features and absences, which criteria sets they satisfy, whether intent fell inside the hour, that the imaging changed no management, and any microbiological yield lost to prior antimicrobials, with organism and outcome left uncertified.' },
    ],
    clinicalReview: { reviewer: 'UNSIGNED', credential: 'UNSIGNED', institution: 'UNSIGNED',
      competingInterests: 'None declared', reviewedOn: '1970-01-01', reviewBy: '1970-01-01', contentVersion: '0.1.0', sources: [
        'National Institute for Health and Care Excellence. Meningitis (bacterial) and meningococcal disease: recognition, diagnosis and management. NICE guideline NG240. Published 2024-03-19, last reviewed 2024-03-19. Antibiotics within 1 hour of arrival; blood tests and lumbar puncture before antibiotics if safe and not causing clinically significant delay; do not routinely perform neuroimaging before lumbar puncture; image for new focal neurological features, abnormal pupillary reactions, GCS 9 or less or a progressive and sustained or rapid fall, or risk factors for an evolving space-occupying lesion; do not rule out bacterial meningitis on a normal CRP, procalcitonin, or white cell count.',
        'World Health Organization. WHO guidelines on meningitis diagnosis, treatment and care. Published 2025-04-10. Cranial imaging should not be performed routinely, strong recommendation on very low certainty; where imaging is readily accessible, image before lumbar puncture for GCS below 10, focal neurological signs, cranial nerve deficits, papilloedema, new-onset seizures in adults, or a severe immunocompromised state; treatment should not be delayed for cranial imaging. None of the included peripheral blood tests can confirm or exclude the diagnosis.',
        'Glimåker M, Johansson B, Grindborg Ö, et al. Adult bacterial meningitis: earlier treatment and improved outcome following guideline revision promoting prompt lumbar puncture. Clin Infect Dis. 2018;66(3):321-328. doi:10.1093/cid/cix806. Indications for neuroimaging before lumbar puncture existed in 7%, 32%, and 65% of the same cohort under Swedish, ESCMID, and IDSA criteria respectively. Lumbar puncture without previous computed tomography was associated with mortality of 14 of 323 (4%) versus 37 of 378 (10%). Observational, and confounding by indication is not excluded.',
        'Tunkel AR, Hartman BJ, Kaplan SL, et al. Practice Guidelines for the Management of Bacterial Meningitis. Clin Infect Dis. 2004;39(9):1267-1284. Marked ARCHIVED by the Infectious Diseases Society of America, with data published through May 2004. Recommends computed tomography before lumbar puncture for an immunocompromised state, an abnormal level of consciousness, age 60 or over, a history of central nervous system disease, a seizure within one week, or specific focal findings.',
      ] },
    limitations: ['meningitis-imaging-presentation-and-scan-result-are-authored',
      'meningitis-imaging-controls-are-recording-and-comparison-only',
      'meningitis-imaging-criteria-disagreement-is-the-lesson-not-a-verdict'],
  },
  patient: {
    ageYears: 68, sex: 'male', heightCm: 176, weightKg: 81, asaClass: 3,
    diagnosis: 'Authored suspected bacterial meningitis whose pre-puncture imaging indication depends on which published criteria set is applied',
    procedure: 'calm feature recording, criteria comparison, bounded antimicrobial intent, and handoff practice',
    comorbidities: ['Kidney transplant four years ago; maintenance immunosuppression; hypertension'],
    medications: ['Maintenance immunosuppression continues under transplant-team direction; antimicrobial and adjunct decisions remain qualified-team work'],
    allergies: ['No known drug allergies'], fasting: 'Not relevant to the infectious-disease fixture',
    baseline: { heartRateBpm: 104, meanArterialMmHg: 92, strokeVolumeMl: 64,
      hemoglobinGPerDl: 12.1, bloodVolumeMl: 5_300, coreTemperatureC: 38.7,
      arterialStiffness: 1.2, baroreflexGain: 0.6, fixedStrokeVolume: false },
    airway: { difficulty: 0.1, difficultMaskVentilation: false,
      assessment: 'Confused but obeying commands and protecting the airway in the supplied fixture' },
    respiratory: { profile: 'healthy' },
  },
  equipment: { monitoring: ['ecg', 'nibp', 'pulse-oximetry', 'temperature'], airwayDevice: 'facemask',
    ventilator: { mode: 'manual', fio2: 0.21, tidalVolumeMl: 480, respiratoryRateBpm: 12,
      freshGasFlowLPerMin: 10, delivering: false } }, formulary: [],
  timeline: [
    { id: 'meningitis-imaging-presentation', type: 'narrative', target: 'meningitis-imaging', atTick: 0,
      severity: 'warning', message: 'A 68-year-old kidney transplant recipient on maintenance immunosuppression arrives with twelve hours of headache, fever, and neck stiffness. Authored monitor state is sinus tachycardia 104/min, BP 128/74 mmHg, RR 20/min, SpO2 96% in air, and T 38.7 C. He is confused but obeying commands, with a Glasgow Coma Scale of 14. There is no focal neurological deficit, no seizure, no papilloedema, no pupillary abnormality, and no purpura. The airway is protected and there is no shock and no bleeding risk.' },
    { id: 'meningitis-imaging-evidence', type: 'narrative', target: 'meningitis-imaging-evidence', atTick: 0,
      severity: 'warning', message: 'Supplied laboratory evidence is C-reactive protein 142 mg/L, white cells 15.1 x10^9/L, and platelets 194 x10^9/L. Three features are present that appear on some published lists of indications for cranial imaging before lumbar puncture: age 68, a severely immunocompromised state, and a Glasgow Coma Scale of 14. Whether they indicate imaging depends entirely on which list is being used. The Swedish national criteria and NICE NG240 do not list any of them, so under those sets this patient goes straight to lumbar puncture. ESCMID lists a severely immunocompromised state, and the archived IDSA guideline lists immunocompromise, an abnormal level of consciousness, and age 60 or over, so under those sets this patient is imaged first. WHO lists a severe immunocompromised state where imaging is readily accessible. The patient has not changed between those five readings.' },
    { id: 'meningitis-imaging-boundary', type: 'narrative', target: 'meningitis-imaging-boundary', atTick: 0,
      severity: 'warning', message: 'Record the three triggering features and, just as deliberately, the absences beside them, because every criteria set turns on exactly which features are and are not present; activate time-critical infection, neurology, and nursing ownership, with blood cultures drawn by the qualified team before antimicrobials rather than reported before them; record bounded qualified-team antimicrobial intent inside the one-hour ceiling, which does not wait for imaging or for the puncture; compare the five published criteria sets against this one patient; review the boundaries and their certainty; and arrange continuous observation, because the features that would change the imaging answer are the ones that can change during a wait. Treating a scan first as the safe default, holding antimicrobials until the puncture, excluding meningitis on a normal C-reactive protein, and excluding it on a negative Gram stain are all refused. No agent, dose, route, combination, adjunct, imaging request, interpretation, or procedure is exposed. After elapsed simulated time the receiving unit applies its own local criteria, which include a severely immunocompromised state, and the patient goes for imaging; that decision belongs to the unit and its adopted rule set rather than to the learner or to this patient. The scan later returns showing no space-occupying lesion and no midline shift, and it changes no management, which is the common result rather than a lucky one. The neurology deliberately does not move, because a deterioration would end the disagreement and make this a different lesson about escalation. The one-hour antimicrobial target rests on evidence its own guideline developers graded very low to low quality; it is a system-design margin rather than a validated biological deadline, and that does not make missing it acceptable. In a published cohort, the same population met the imaging criteria in roughly seven, thirty-two, and sixty-five percent of cases under three of these sets, and lumbar puncture without preceding imaging was associated with lower mortality and more patients treated inside the hour; that comparison is observational and confounding by indication is not excluded. One widely cited criteria set is marked archived by its issuing society with a data cutoff of 2004. No individualized effect, treatment causality, organism, eligibility, disposition, prognosis, or outcome is reported. Qualified teams retain antimicrobial selection and delivery, the adjunctive corticosteroid decision and whether it continues, the puncture, organism identification, public health notification, and hearing assessment. After another elapsed interval, hand off the recorded features and absences, which criteria sets they satisfy, whether intent fell inside the hour, what the pathway cost in time, any microbiological yield lost, disposition, and outcome uncertainty. The controls do not take history; examine; acquire or interpret observations, laboratory, imaging, cerebrospinal fluid, or another test; classify; diagnose; select or deliver a drug, dose, route, fluid, oxygen, or device; perform a procedure; determine eligibility, disposition, or prognosis; or predict response, organism, survival, or outcome.' },
  ],
  // Authored states are labelled Open Sim Lab teaching conventions, as this lesson's limitations say;
  // a row cites a source only where the change is a published rule rather than authored physiology.
  stateTransitions: {
    initial: { state: 'Suspected bacterial meningitis; criteria disagree on imaging first', teachingConvention: true },
    transitions: [
      { eventId: 'local-pathway-applied', to: 'Sent for imaging before lumbar puncture under local criteria',
        trigger: 'The receiving unit applied local criteria that include a severely immunocompromised state, and the patient went for cranial imaging.', sourceLocator: 'Tunkel 2004 (IDSA, archived): CT before lumbar puncture for an immunocompromised state.' },
      { eventId: 'ceiling-passed', to: 'The one-hour antibiotic ceiling has passed without intent',
        trigger: 'One hour passed since arrival with no antimicrobial intent recorded.', sourceLocator: 'NICE NG240 (2024): antibiotics within 1 hour of arrival; imaging must not delay them.' },
      { eventId: 'imaging-resulted', to: 'Scan reported: nothing contraindicates lumbar puncture',
        trigger: 'The scan was reported with no space-occupying lesion and no midline shift.', teachingConvention: true },
      { eventId: 'handoff', to: 'Handed off; practice ends, not care',
        trigger: 'The learner handed off once every handoff gate this lesson sets was met.', teachingConvention: true },
      { eventId: 'instructor-takeover', to: 'Stopped by instructor takeover',
        trigger: 'The rehearsal reached its authored time limit without a handoff.', teachingConvention: true },
    ],
  },
  debrief: { rubric: [
    { id: 'meningitis-imaging-trajectory', objectiveId: 'reconcile-infectious-disease-meningitis-imaging-the-features-and-their-absences', question: 'Which features were present, and which absences mattered just as much?' },
    { id: 'meningitis-imaging-recognition', objectiveId: 'recognize-infectious-disease-meningitis-imaging-that-the-rule-sets-disagree', question: 'What changed between the five readings, and what did not?' },
    { id: 'meningitis-imaging-activation', objectiveId: 'activate-infectious-disease-meningitis-imaging-ownership-without-waiting-on-the-question', question: 'What proceeded without waiting for the imaging question to be settled?' },
    { id: 'meningitis-imaging-boundaries', objectiveId: 'review-infectious-disease-meningitis-imaging-boundaries-and-their-certainty', question: 'How certain is the evidence behind the one-hour target and the mortality comparison?' },
    { id: 'meningitis-imaging-reassessment', objectiveId: 'record-infectious-disease-meningitis-imaging-intent-that-does-not-wait', question: 'What did the scan change, and what did the wait cost?' },
    { id: 'meningitis-imaging-handoff', objectiveId: 'handoff-infectious-disease-meningitis-imaging-what-the-pathway-cost', question: 'What travelled with the patient, and what was permanently lost?' },
  ] },
};
