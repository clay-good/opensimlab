/** A reported negative scan, a patient off his operation's course, and a decision neither can make. */

import type { Scenario } from '@anesthesia/scenarios/types';

export const NEGATIVE_SCAN_A_SCAN_THAT_CANNOT_SAY_NO: Scenario = {
  schemaVersion: 1,
  metadata: {
    id: 'negative-scan-a-scan-that-cannot-say-no', version: '0.1.0', maturity: 'preview',
    title: 'A negative scan: a scan that cannot say no', author: 'Open Sim Lab',
    license: 'CC BY-SA 4.0', estimatedMinutes: 9, difficulty: 'intermediate', objectives: [
      { id: 'record-surgery-trauma-negative-scan-the-course-the-operation-predicts', statement: 'Record the operation as the course everything else is read against.', measure: 'The sigmoid resection with a primary colorectal anastomosis five days ago, without a diverting stoma, was recorded together with what that operation predicts by day five, without learner examination, imaging, or diagnosis.' },
      { id: 'record-surgery-trauma-negative-scan-a-trajectory-not-a-reading', statement: 'Record the failure to progress against that course rather than a single reading.', measure: 'No flatus, oral intake not tolerated, a rising analgesia requirement, and a heart rate above 100 sustained across 36 hours were recorded together as a divergence with a duration, and dismissing the presentation as ordinary postoperative noise was refused.' },
      { id: 'recognize-surgery-trauma-negative-scan-a-report-is-not-an-exclusion', statement: 'Recognize that a reported negative scan does not exclude the leak.', measure: 'Excluding an anastomotic leak on the strength of the report was refused, and the record stated the published negative predictive values of 0.70 and 88 percent, that the report says no evidence of a leak rather than none, and that the reported free fluid and free gas are compatible with both expected postoperative appearances and a leak.' },
      { id: 'activate-surgery-trauma-negative-scan-the-team-that-made-the-anastomosis', statement: 'Return the patient to the team that made the anastomosis.', measure: 'The operating surgical team was contacted with the operation, the failure to progress, and the limits of the reported scan stated together, and repeating the scan tomorrow and reviewing then was refused.' },
      { id: 'record-surgery-trauma-negative-scan-bounded-surgical-intent', statement: 'Record bounded qualified-team surgical intent without selecting anything.', measure: 'Re-imaging, direct assessment of the anastomosis, and any return to theatre were recorded as the qualified surgical team’s decisions, and no investigation, drug, dose, route, or operation was chosen or displayed.' },
      { id: 'review-surgery-trauma-negative-scan-two-small-literatures', statement: 'Review the boundaries and their certainty on both sides.', measure: 'That abnormal vital signs after bowel resection are common with a positive predictive value of 4 to 11 percent, that the same study reports 19 leaks among 271 complications in 452 patients and concludes only that single signs do not identify them, and that delayed reintervention after a false-negative scan carried mortality of 62.5 percent in eight patients and 45.5 against 4.2 percent in another single-centre series, were all kept explicit as small numbers that decide nothing here.' },
      { id: 'handoff-surgery-trauma-negative-scan-a-course-that-travels', statement: 'Hand off a trajectory rather than a set of numbers.', measure: 'The handoff preserved the operation and the day, the failure to progress against the expected course, what the reported scan does and does not exclude, the contact with the operating team, and the bounded surgical intent, with no leak, decision, or outcome certified.' },
    ],
    clinicalReview: { reviewer: 'UNSIGNED', credential: 'UNSIGNED', institution: 'UNSIGNED',
      competingInterests: 'None declared', reviewedOn: '1970-01-01', reviewBy: '1970-01-01', contentVersion: '0.1.0', sources: [
        'Erb L, Hyman NH, Osler T. Abnormal vital signs are common after bowel resection and do not predict anastomotic leak. J Am Coll Surg. 2014;218(6):1195-9. 452 consecutive patients undergoing intestinal anastomosis, July 2009 to July 2011; 141 (31.2%) suffered 271 complications including 19 anastomotic leaks; tachycardia and tachypnea were almost routine, occurring in more than half of patients frequently throughout the postoperative period; the positive predictive value of any aberrant vital sign or white blood cell count ranged between 4% and 11%.',
        'Kornmann VN, van Ramshorst B, Smits AB, Bollen TL, Boerma D. Beware of false-negative CT scan for anastomotic leakage after colonic surgery. Int J Colorectal Dis. 2014;29(4):445-51. 524 patients with a leakage rate of 10.9% (n=57) and mortality after leakage of 21.1% (n=12); CT sensitivity 0.59 (95% CI 0.43-0.73), specificity 0.88 (95% CI 0.75-0.95), positive predictive value 0.82 (95% CI 0.64-0.92), negative predictive value 0.70 (95% CI 0.57-0.81), accuracy 74%; delayed reintervention due to a false-negative CT outcome resulted in death in 62.5% (n=5).',
        'Marres CCM, van de Ven AWH, Leijssen LGJ, Verbeek PCM, Bemelman WA, Buskens CJ. Colorectal anastomotic leak: delay in reintervention after false-negative computed tomography scan is a reason for concern. Tech Coloproctol. 2017;21(9):709-714. 628 patients reviewed, CT performed in 127, leakage in 49 (7.8%); positive and negative predictive values 78% and 88%, sensitivity 73%, specificity 91%; mortality after a false-negative scan 5/11 (45.5%) against 1/24 (4.2%) (p<0.005), with a significant increase in length of stay.',
      ] },
    limitations: ['negative-scan-presentation-and-team-response-are-authored',
      'negative-scan-controls-are-recording-and-escalation-only',
      'negative-scan-single-centre-figures-are-not-a-decision-rule'],
  },
  patient: {
    ageYears: 68, sex: 'male', heightCm: 174, weightKg: 82, asaClass: 3,
    diagnosis: 'Authored fifth postoperative day after colorectal anastomosis, with a failure to progress and a reported negative abdominal CT',
    procedure: 'calm course recording, evidence-boundary review, escalation to the operating team, and handoff practice',
    comorbidities: ['Sigmoid adenocarcinoma resected five days ago; primary colorectal anastomosis without diversion'],
    medications: ['All prescribing, investigation, and operative decisions remain qualified-team work'],
    allergies: ['No known drug allergies'], fasting: 'Not tolerating oral intake in the supplied fixture',
    baseline: { heartRateBpm: 110, meanArterialMmHg: 82, strokeVolumeMl: 62,
      hemoglobinGPerDl: 10.9, bloodVolumeMl: 5_200, coreTemperatureC: 37.4,
      arterialStiffness: 1.1, baroreflexGain: 0.8, fixedStrokeVolume: false },
    airway: { difficulty: 0.1, difficultMaskVentilation: false,
      assessment: 'Alert and speaking in full sentences in the supplied fixture' },
    respiratory: { profile: 'healthy' },
  },
  equipment: { monitoring: ['nibp', 'pulse-oximetry', 'temperature'], airwayDevice: 'facemask',
    ventilator: { mode: 'manual', fio2: 0.21, tidalVolumeMl: 500, respiratoryRateBpm: 12,
      freshGasFlowLPerMin: 10, delivering: false } }, formulary: [],
  timeline: [
    { id: 'negative-scan-presentation', type: 'narrative', target: 'negative-scan', atTick: 0,
      severity: 'warning', message: 'A 68-year-old man is on the surgical ward on the fifth day after a sigmoid resection with a primary colorectal anastomosis and no diverting stoma. Authored observations are heart rate 110/min, blood pressure 110/68 mmHg, respiratory rate 22/min, oxygen saturation 95% in air, temperature 37.4 C, and alert. The heart rate has been above 100 for 36 hours. He has passed no flatus, is not tolerating oral intake, and needs more analgesia than yesterday. An abdominal CT eighteen hours ago is reported as no evidence of an anastomotic leak, with a small volume of free fluid and free gas within expected postoperative appearances. Nothing has changed since, in either direction.' },
    { id: 'negative-scan-evidence', type: 'narrative', target: 'negative-scan-evidence', atTick: 0,
      severity: 'warning', message: 'Two published findings pull in opposite directions and neither settles this. In 452 consecutive bowel resections, tachycardia and tachypnoea were almost routine, occurring in more than half of patients repeatedly through the postoperative period, and the positive predictive value of any aberrant vital sign or white cell count was between 4 and 11 percent; that study found 19 leaks among 271 complications and concluded that these signs do not identify them. Against that, the sensitivity of abdominal CT for anastomotic leakage was 0.59 with a negative predictive value of 0.70 in one series of 524 patients with a 10.9 percent leak rate, and 73 percent with a negative predictive value of 88 percent in another of 628; in the first, delayed reintervention after a false-negative scan ended in death in 62.5 percent of those patients, and in the second the mortality after a false-negative scan was 45.5 percent against 4.2 percent. So a single observation cannot establish this and the scan cannot exclude it. What is left is whether this patient is following the course his own operation predicts, and he is not.' },
    { id: 'negative-scan-boundary', type: 'narrative', target: 'negative-scan-boundary', atTick: 0,
      severity: 'warning', message: 'Record the operation and the course it predicts by day five; record the failure to progress against that course with its duration; record what the reported scan does and does not exclude; contact the team that made the anastomosis; record bounded qualified-team surgical intent without selecting anything; and review the boundaries and their certainty. Excluding a leak because the scan was negative, dismissing the observations as routine after bowel surgery, repeating the scan tomorrow and reviewing then, and starting ward treatment aimed at the numbers overnight are all refused. No drug, dose, route, fluid, investigation, or procedure is exposed, and the learner performs no examination and orders no test. After elapsed simulated time the observations are repeated unchanged, he has vomited once, and he has still passed no flatus. The operating team answers only if it was contacted, confirms the procedure, the anastomosis and the findings from its own record, states that a report of no evidence of a leak is not the same as no leak, and takes ownership of re-imaging, direct assessment, and any return to theatre. The patient deliberately does not deteriorate, because a crash would make this decision for the learner and remove the lesson. No individualized effect, leak, causality, eligibility, disposition, prognosis, or outcome is reported. Qualified teams retain investigation, prescribing, and every operative decision. After another elapsed interval, hand off the operation and day, the course, the limits of the scan, the contact made, the bounded intent, disposition, and outcome uncertainty. The controls do not take history; examine; acquire or interpret observations, laboratory, endoscopic, imaging, or another test; diagnose; select or deliver a drug, dose, route, fluid, oxygen, or device; perform a procedure; determine eligibility, disposition, or prognosis; or predict response, survival, or outcome.' },
  ],
  // Every state below is authored for teaching, as this lesson's limitations say, so each is
  // labelled an Open Sim Lab teaching convention in the Why panel rather than given a source.
  stateTransitions: {
    initial: { state: 'Day five, off his operation’s course, with a scan reported negative', teachingConvention: true },
    transitions: [
      { eventId: 'round-completed', to: 'A further round unchanged, with a vomit and still no flatus',
        trigger: 'The observations were repeated unchanged; he had vomited once and still passed no flatus.', teachingConvention: true },
      { eventId: 'team-responded', to: 'The operating team has answered and owns what happens next',
        trigger: 'Sixty simulated minutes after the learner contacted the operating team, that team answered.', teachingConvention: true },
      { eventId: 'handoff', to: 'Handed off; practice ends, not care',
        trigger: 'The learner handed off once every handoff gate this lesson sets was met.', teachingConvention: true },
      { eventId: 'instructor-takeover', to: 'Stopped by instructor takeover',
        trigger: 'The rehearsal reached its authored time limit without a handoff.', teachingConvention: true },
    ],
  },
  debrief: { rubric: [
    { id: 'negative-scan-course', objectiveId: 'record-surgery-trauma-negative-scan-the-course-the-operation-predicts', question: 'What should this patient have been doing by the fifth day, and who decides that?' },
    { id: 'negative-scan-trajectory', objectiveId: 'record-surgery-trauma-negative-scan-a-trajectory-not-a-reading', question: 'Which of the things you recorded would have been unremarkable on its own?' },
    { id: 'negative-scan-report', objectiveId: 'recognize-surgery-trauma-negative-scan-a-report-is-not-an-exclusion', question: 'What did the scan report actually say, and what did you hear it say?' },
    { id: 'negative-scan-activation', objectiveId: 'activate-surgery-trauma-negative-scan-the-team-that-made-the-anastomosis', question: 'Who needed to be told, and what were you asking them for?' },
    { id: 'negative-scan-intent', objectiveId: 'record-surgery-trauma-negative-scan-bounded-surgical-intent', question: 'Where does your part of this decision stop?' },
    { id: 'negative-scan-boundaries', objectiveId: 'review-surgery-trauma-negative-scan-two-small-literatures', question: 'Two small studies point opposite ways. What does each of them license you to do?' },
    { id: 'negative-scan-handoff', objectiveId: 'handoff-surgery-trauma-negative-scan-a-course-that-travels', question: 'What travelled with the patient, and what stayed open?' },
  ] },
};
