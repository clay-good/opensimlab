/** A clot nobody was looking for, and a recommendation the evidence only conditionally supports. */

import type { Scenario } from '@anesthesia/scenarios/types';

export const INCIDENTAL_CLOT_A_DECISION_THE_EVIDENCE_CANNOT_MAKE: Scenario = {
  schemaVersion: 1,
  metadata: {
    id: 'incidental-clot-a-decision-the-evidence-cannot-make', version: '0.1.0', maturity: 'preview',
    title: 'An incidental clot: a decision the evidence cannot make', author: 'Open Sim Lab',
    license: 'CC BY-SA 4.0', estimatedMinutes: 9, difficulty: 'intermediate', objectives: [
      { id: 'record-oncology-incidental-clot-how-the-finding-was-found', statement: 'Record the finding together with how it was found.', measure: 'A segmental pulmonary embolus reported four days ago on a response-assessment scan was recorded as an embolus found on a scan not performed for suspected embolus, and the word incidental was recorded as describing the route to the finding rather than its significance, without learner examination, imaging, or diagnosis.' },
      { id: 'recognize-oncology-incidental-clot-a-conditional-recommendation', statement: 'Recognize a conditional recommendation on very low certainty as an instruction to decide with the patient.', measure: 'The record carried that the panel suggests short-term anticoagulation rather than observation as a conditional recommendation on very low certainty, that no systematic review or randomised trial addressed the question, and that the panel named it a research priority.' },
      { id: 'record-oncology-incidental-clot-the-benefit-and-the-harm-together', statement: 'Record the benefit and the harm as figures, together.', measure: 'About 89 fewer deaths and 77 fewer symptomatic emboli per 1000 were recorded alongside about 128 more major bleeds per 1000 on very uncertain evidence, together with the registry cohort in which major and fatal bleeding exceeded symptomatic and fatal embolism during anticoagulation, and neither direction was recorded without the other.' },
      { id: 'record-oncology-incidental-clot-this-patients-bleeding-risk', statement: 'Record this patient’s own bleeding risk rather than a general one.', measure: 'Two months of intermittent bleeding from the primary tumour, most recently last week, with a drifting haemoglobin, were recorded as the input the guidance says should weigh the decision, and neither dismissal as incidental nor immediate anticoagulation was allowed to bypass it.' },
      { id: 'activate-oncology-incidental-clot-a-decision-returned-to-its-owner', statement: 'Return the decision to the service that owns it.', measure: 'The treating oncology service was contacted with the finding, the bleeding history, and the patient’s own account of it, asking for a decision rather than reporting one, and leaving it for the clinic letter was refused because the report had already gone four days unacknowledged.' },
      { id: 'record-oncology-incidental-clot-a-decision-made-with-him', statement: 'Record the decision as one to be made with the patient.', measure: 'The record stated that the recommendation is conditional, that the benefit and the harm were put to him in the same conversation, and that his bleeding history and his own account of it are deciding inputs, with no agreement recorded because none had been reached.' },
      { id: 'review-oncology-incidental-clot-boundaries-and-their-certainty', statement: 'Review the boundaries and their certainty.', measure: 'That incidental pulmonary embolism is reported in roughly 3 percent of cancer patients, that the pooled analysis followed 926 patients from 11 cohorts with a six-month mortality of about 37 percent belonging to the illness rather than the clot or its treatment, that the panel’s estimates are observational, and that subsegmental clots carried a comparable recurrence risk to more proximal ones, were all kept explicit.' },
      { id: 'handoff-oncology-incidental-clot-an-unresolved-decision', statement: 'Hand off a decision that is still open.', measure: 'The handoff preserved the finding with how it was found, the conditional strength and very low certainty, the benefit and harm as figures rather than a conclusion, the bleeding history with the patient’s account of it, and the contact made, with no decision, treatment, or outcome certified.' },
    ],
    clinicalReview: { reviewer: 'UNSIGNED', credential: 'UNSIGNED', institution: 'UNSIGNED',
      competingInterests: 'None declared', reviewedOn: '1970-01-01', reviewBy: '1970-01-01', contentVersion: '0.1.0', sources: [
        'Lyman GH, Carrier M, Ay C, et al. American Society of Hematology 2021 guidelines for management of venous thromboembolism: prevention and treatment in patients with cancer. Blood Adv. 2021;5(4):927-974. Recommendation 26: for patients with cancer and incidental (unsuspected) pulmonary embolism, the panel suggests short-term anticoagulation treatment rather than observation (conditional recommendation, very low certainty in the evidence of effects). No systematic review or randomised trial addressed the question; certainty judged very low for risk of bias, inconsistency and imprecision; named a research priority. Mortality RR 0.81 (95% CI 0.67-0.98), 89 fewer per 1000; symptomatic PE RR 0.36 (0.18-0.72), 77 fewer per 1000; major bleeding RR 3.00 (1.21-7.47), 128 more per 1000. Good practice statement 1: consideration of treatment should rest on the individual risk of thrombosis and major bleeding after full discussion of the potential benefits and harms.',
        'van der Hulle T, den Exter PL, Planquette B, et al. Risk of recurrent venous thromboembolism and major hemorrhage in cancer-associated incidental pulmonary embolism among treated and untreated patients: a pooled analysis of 926 patients. J Thromb Haemost. 2016;14(1):105-113. Incidental pulmonary embolism is defined as pulmonary embolism diagnosed on computed tomography not performed for suspected pulmonary embolism, estimated to occur in 3.1% of all cancer patients. Weighted pooled six-month risks across 11 cohorts: recurrent VTE 5.8%, major haemorrhage 4.7%, mortality 37%. Recurrence 12% in untreated patients. Recurrence risk after subsegmental incidental embolism comparable to more proximal (HR 1.1, 95% CI 0.50-2.4).',
        'Peris M, Jiménez D, Maestre A, et al. Outcome during and after anticoagulant therapy in cancer patients with incidentally found pulmonary embolism. Eur Respir J. 2016;48(5):1360-1368. In 715 RIETE registry patients, during anticoagulation the rate of major bleeding exceeded the rate of symptomatic pulmonary embolism (10.1 versus 3.17 per 100 patient-years) and fatal bleeding exceeded fatal pulmonary embolism; the authors conclude the risk-benefit ratio of anticoagulant therapy in these patients is uncertain and must be evaluated in further studies.',
      ] },
    limitations: ['incidental-clot-presentation-and-service-response-are-authored',
      'incidental-clot-controls-are-recording-and-escalation-only',
      'incidental-clot-figures-are-population-estimates-on-very-low-certainty'],
  },
  patient: {
    ageYears: 71, sex: 'male', heightCm: 174, weightKg: 71, asaClass: 3,
    diagnosis: 'Authored incidentally reported segmental pulmonary embolus in metastatic colorectal cancer with ongoing tumour bleeding',
    procedure: 'calm finding recording, certainty and trade-off review, escalation to the treating service, and handoff practice',
    comorbidities: ['Metastatic colorectal cancer on systemic therapy; intermittent bleeding from the primary tumour over two months'],
    medications: ['All prescribing, anticoagulation, and treatment decisions remain qualified-team work'],
    allergies: ['No known drug allergies'], fasting: 'Not relevant to the clinic fixture',
    baseline: { heartRateBpm: 78, meanArterialMmHg: 92, strokeVolumeMl: 68,
      hemoglobinGPerDl: 10.4, bloodVolumeMl: 4_800, coreTemperatureC: 36.6,
      arterialStiffness: 1.2, baroreflexGain: 0.8, fixedStrokeVolume: false },
    airway: { difficulty: 0.1, difficultMaskVentilation: false,
      assessment: 'Alert, orientated, and speaking in full sentences in the supplied fixture' },
    respiratory: { profile: 'healthy' },
  },
  equipment: { monitoring: ['nibp', 'pulse-oximetry', 'temperature'], airwayDevice: 'facemask',
    ventilator: { mode: 'manual', fio2: 0.21, tidalVolumeMl: 480, respiratoryRateBpm: 12,
      freshGasFlowLPerMin: 10, delivering: false } }, formulary: [],
  timeline: [
    { id: 'incidental-clot-presentation', type: 'narrative', target: 'incidental-clot', atTick: 0,
      severity: 'warning', message: 'A 71-year-old man with metastatic colorectal cancer attends a routine review. A computed tomogram performed four days ago to assess response reports, among its findings, a segmental pulmonary embolus in the right lower lobe. He has no chest symptoms. Authored observations are heart rate 78/min, blood pressure 128/74 mmHg, respiratory rate 15/min, oxygen saturation 97% in air, temperature 36.6 C, and alert. He has had intermittent bleeding from the primary tumour for two months, most recently last week, with a haemoglobin that has drifted down. Nobody has acknowledged the report.' },
    { id: 'incidental-clot-evidence', type: 'narrative', target: 'incidental-clot-evidence', atTick: 0,
      severity: 'warning', message: 'Incidental pulmonary embolism means an embolus found on a scan not performed for suspected embolus; it is reported in roughly 3 percent of cancer patients. The guideline panel suggests short-term anticoagulation rather than observation for this presentation, as a conditional recommendation on very low certainty in the evidence of effects, having found no systematic review and no randomised trial addressing the question. From the panel’s figures, treatment may mean about 89 fewer deaths and 77 fewer symptomatic emboli per 1000, and about 128 more major bleeds per 1000. In the registry cohort the panel drew on, major bleeding exceeded symptomatic embolism during anticoagulation and fatal bleeding exceeded fatal embolism, and those authors concluded the risk-benefit ratio is uncertain. Both reflexes available here are wrong in the same way: each answers a question the evidence has not settled.' },
    { id: 'incidental-clot-boundary', type: 'narrative', target: 'incidental-clot-boundary', atTick: 0,
      severity: 'warning', message: 'Record the finding with how it was found; record the strength and certainty of the recommendation alongside it; record the benefit and the harm together as figures rather than as a conclusion; record this patient’s own bleeding risk; contact the treating service asking for a decision rather than reporting one; record the decision as one to be made with him; and review the boundaries and their certainty. Filing it as incidental with no action, starting anticoagulation on the grounds that an embolus is an embolus, waiting for symptoms, and leaving it for the clinic letter are all refused. No drug, dose, route, fluid, investigation, or procedure is exposed, and the learner performs no examination and orders no test. After elapsed simulated time he asks the question himself and says what frightens him, unprompted. The treating service answers only if it was contacted, accepts the finding as a decision rather than an automatic action, takes ownership of whether to anticoagulate and with what, and asks that the bleeding history travel with the referral. He is well throughout and stays well, because a deteriorating patient would answer the question for the learner. No individualized effect, treatment causality, eligibility, disposition, prognosis, or outcome is reported, and no agreement is recorded because none is reached. Qualified teams retain prescribing and every treatment decision. After another elapsed interval, hand off the finding, the certainty, the figures in both directions, the bleeding history, the contact made, and the open decision. The controls do not take history; examine; acquire or interpret observations, imaging, laboratory, or another test; diagnose; select or deliver a drug, dose, route, fluid, oxygen, or device; perform a procedure; determine eligibility, disposition, or prognosis; or predict response, survival, or outcome.' },
  ],
  // Authored states are labelled Open Sim Lab teaching conventions, as this lesson's limitations say.
  stateTransitions: {
    initial: { state: 'A clot found by chance on a scan, in a patient who is bleeding', teachingConvention: true },
    transitions: [
      { eventId: 'patient-question', to: 'He has asked whether he must be treated if he feels well',
        trigger: 'He asked the question himself: if he feels completely well, does he have to have this treatment.', teachingConvention: true },
      { eventId: 'service-responded', to: 'The treating oncology service has answered',
        trigger: '60 simulated minutes after the learner chose to escalate to the treating service, the treating oncology service answered.', teachingConvention: true },
      { eventId: 'handoff', to: 'Handed off; practice ends, not care',
        trigger: 'The learner handed off once every handoff gate this lesson sets was met.', teachingConvention: true },
      { eventId: 'instructor-takeover', to: 'Stopped by instructor takeover',
        trigger: 'The rehearsal reached its authored time limit without a handoff.', teachingConvention: true },
    ],
  },
  debrief: { rubric: [
    { id: 'incidental-clot-finding', objectiveId: 'record-oncology-incidental-clot-how-the-finding-was-found', question: 'What does the word incidental actually tell you about this clot?' },
    { id: 'incidental-clot-certainty', objectiveId: 'recognize-oncology-incidental-clot-a-conditional-recommendation', question: 'What does a conditional recommendation on very low certainty ask you to do?' },
    { id: 'incidental-clot-tradeoff', objectiveId: 'record-oncology-incidental-clot-the-benefit-and-the-harm-together', question: 'Which of the two figures would you have been tempted to record alone?' },
    { id: 'incidental-clot-bleeding', objectiveId: 'record-oncology-incidental-clot-this-patients-bleeding-risk', question: 'What did this patient bring to the decision that the guideline could not?' },
    { id: 'incidental-clot-activation', objectiveId: 'activate-oncology-incidental-clot-a-decision-returned-to-its-owner', question: 'Who needed to be told, and what were you asking them for?' },
    { id: 'incidental-clot-shared', objectiveId: 'record-oncology-incidental-clot-a-decision-made-with-him', question: 'What would it have taken to make this decision for him instead of with him?' },
    { id: 'incidental-clot-boundaries', objectiveId: 'review-oncology-incidental-clot-boundaries-and-their-certainty', question: 'Whose mortality is the 37 percent, and what does it not tell you?' },
    { id: 'incidental-clot-handoff', objectiveId: 'handoff-oncology-incidental-clot-an-unresolved-decision', question: 'What travelled with the patient, and what was deliberately left open?' },
  ] },
};
