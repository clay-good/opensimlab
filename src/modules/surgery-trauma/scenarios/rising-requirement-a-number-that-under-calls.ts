/** A limb whose only moving finding is how much he keeps asking for. */

import type { Scenario } from '@anesthesia/scenarios/types';

export const RISING_REQUIREMENT_A_NUMBER_THAT_UNDER_CALLS: Scenario = {
  schemaVersion: 1,
  metadata: {
    id: 'rising-requirement-a-number-that-under-calls', version: '0.1.0', maturity: 'preview',
    title: 'A rising requirement: a number that under-calls', author: 'Open Sim Lab',
    license: 'CC BY-SA 4.0', estimatedMinutes: 8, difficulty: 'intermediate', objectives: [
      { id: 'record-surgery-trauma-rising-requirement-the-clock-on-the-limb', statement: 'Record the injury with the clock already running on it.', measure: 'A closed tibial diaphyseal fracture eight hours ago in a below-knee cast was recorded with the elapsed time as a live quantity rather than a detail, without learner examination, measurement, or diagnosis.' },
      { id: 'record-surgery-trauma-rising-requirement-a-requirement-is-a-finding', statement: 'Record the rising analgesia requirement as the finding.', measure: 'Three escalating requests across eight hours, each sooner than the last, with pain on passive extension of the toes, were recorded as a direction with an interval, and increasing the analgesia and reviewing in the morning was refused as removing the only signal being followed.' },
      { id: 'recognize-surgery-trauma-rising-requirement-an-artery-is-not-a-compartment', statement: 'Recognize that a present pulse says nothing about the compartment.', measure: 'Reasoning from a palpable dorsalis pedis, a warm foot and normal capillary refill to an intact compartment was refused, and the record stated that the pressure closing a compartment is far below the pressure closing that vessel.' },
      { id: 'record-surgery-trauma-rising-requirement-one-reading-is-not-the-quantity', statement: 'Record what a single pressure reading cannot decide.', measure: 'Excluding the diagnosis because one reading of 34 mmHg sat below a remembered cut-off was refused, and the record stated that 53 of 116 monitored patients exceeded an absolute 30 mmHg while three had the syndrome, and that the differential against diastolic followed over time is the quantity that discriminated.' },
      { id: 'activate-surgery-trauma-rising-requirement-call-before-the-number', statement: 'Call the team that owns the decision without waiting for a better number.', measure: 'The on-call surgical team was called with the at-risk limb, the rising requirement and the clock stated together, and waiting for a repeat pressure before telling anyone was refused.' },
      { id: 'record-surgery-trauma-rising-requirement-bounded-decompression-intent', statement: 'Record bounded qualified-team intent without choosing anything.', measure: 'Repeat assessment, continuous rather than single measurement, and any decision to decompress were recorded as the qualified team’s, and no drug, dose, route, threshold, incision, or dressing was chosen or displayed.' },
      { id: 'review-surgery-trauma-rising-requirement-two-numbers-that-fail-differently', statement: 'Review two measures that fail in opposite directions.', measure: 'That clinical findings carried a sensitivity of 13 to 19 percent and a positive predictive value of 11 to 15 percent while their specificity and negative predictive value were 97 to 98, that one finding put the probability near 25 percent and three at 93, and that continuous differential monitoring in 850 tibial fractures reached 94 percent sensitivity and 98 percent specificity, were all kept explicit as tibial-fracture data that does not license waiting.' },
      { id: 'handoff-surgery-trauma-rising-requirement-a-course-that-travels', statement: 'Hand off the clock and the direction.', measure: 'The handoff preserved the hours on the limb, the requirement recorded as a rising trajectory, what one reading could not settle, the call made without waiting for a better number, and the bounded intent, with no diagnosis, operative decision, or outcome certified.' },
    ],
    clinicalReview: { reviewer: 'UNSIGNED', credential: 'UNSIGNED', institution: 'UNSIGNED',
      competingInterests: 'None declared', reviewedOn: '1970-01-01', reviewBy: '1970-01-01', contentVersion: '0.1.0', sources: [
        'Ulmer T. The clinical diagnosis of compartment syndrome of the lower leg: are clinical findings predictive of the disorder? J Orthop Trauma. 2002;16(8):572-7. Systematic review; 1,932 titles screened, 433 abstracts reviewed, 104 articles examined, 4 studies eligible; sensitivity of clinical findings 13% to 19%; specificity and negative predictive value each 97% to 98%; positive predictive value 11% to 15%; probability of the diagnosis approximately 25% with one clinical finding and 93% with three; clinical features are more useful by their absence in excluding the diagnosis than when present in confirming it.',
        'McQueen MM, Court-Brown CM. Compartment monitoring in tibial fractures. The pressure threshold for decompression. J Bone Joint Surg Br. 1996;78(1):99-104. Prospective study of 116 patients with tibial diaphyseal fractures, continuous anterior compartment monitoring for 24 hours; 3 patients (2.6%) had acute compartment syndrome; in the first 12 hours 53 patients had absolute pressures over 30 mmHg and 30 had pressures over 40 mmHg, four higher than 50; only one patient had a differential pressure (diastolic minus compartment) of less than 30 mmHg and had a fasciotomy; two more fell below that differential in the second 12 hours and had fasciotomies; no sequelae in any of the 116 at review at least six months after injury.',
        'McQueen MM, Duckworth AD, Aitken SA, Court-Brown CM. The estimated sensitivity and specificity of compartment pressure monitoring for acute compartment syndrome. J Bone Joint Surg Am. 2013;95(8):673-7. 850 tibial diaphyseal fractures over ten years; estimated sensitivity 94%, specificity 98%, positive predictive value 93%, negative predictive value 99%; of 152 fasciotomies 141 were confirmed acute compartment syndrome and 6 were false positives, with 5 false negatives; of 698 patients without fasciotomy, 689 had no late sequelae at a mean of 59 weeks.',
      ] },
    limitations: ['rising-requirement-presentation-and-team-response-are-authored',
      'rising-requirement-controls-are-recording-and-escalation-only',
      'rising-requirement-tibial-fracture-figures-are-not-a-threshold'],
  },
  patient: {
    ageYears: 24, sex: 'male', heightCm: 181, weightKg: 78, asaClass: 1,
    diagnosis: 'Authored eighth hour after a closed tibial diaphyseal fracture, with a rising analgesia requirement and one inconclusive compartment pressure',
    procedure: 'calm clock recording, evidence-boundary review, escalation to the team that owns the decision, and handoff practice',
    comorbidities: ['Previously well; closed tibial diaphyseal fracture eight hours ago, in a below-knee cast'],
    medications: ['All prescribing, measurement, and operative decisions remain qualified-team work'],
    allergies: ['No known drug allergies'], fasting: 'Fasted since the injury in the supplied fixture',
    baseline: { heartRateBpm: 96, meanArterialMmHg: 92, strokeVolumeMl: 78,
      hemoglobinGPerDl: 14.1, bloodVolumeMl: 5_400, coreTemperatureC: 36.9,
      arterialStiffness: 0.9, baroreflexGain: 1.0, fixedStrokeVolume: false },
    airway: { difficulty: 0.1, difficultMaskVentilation: false,
      assessment: 'Alert and speaking in full sentences in the supplied fixture' },
    respiratory: { profile: 'healthy' },
  },
  equipment: { monitoring: ['nibp', 'pulse-oximetry', 'temperature'], airwayDevice: 'facemask',
    ventilator: { mode: 'manual', fio2: 0.21, tidalVolumeMl: 500, respiratoryRateBpm: 12,
      freshGasFlowLPerMin: 10, delivering: false } }, formulary: [],
  timeline: [
    { id: 'rising-requirement-presentation', type: 'narrative', target: 'rising-requirement', atTick: 0,
      severity: 'warning', message: 'A 24-year-old man is on the ward eight hours after a closed tibial diaphyseal fracture, immobilised in a below-knee cast. He has asked for something more for the pain three times, each request sooner than the last, and passive extension of his toes hurts. Authored observations are heart rate 96/min, blood pressure 128/74 mmHg, respiratory rate 18/min, oxygen saturation 99% in air, temperature 36.9 C, and alert. The foot is warm, the dorsalis pedis is easily felt, capillary refill is under two seconds, and sensation in the first web space is intact. A single compartment pressure was measured once and recorded as 34 mmHg, and the note beside it says the pressure was not diagnostic.' },
    { id: 'rising-requirement-evidence', type: 'narrative', target: 'rising-requirement-evidence', atTick: 0,
      severity: 'warning', message: 'Both of the usual slogans fail here, in opposite directions. A review of four eligible studies found the clinical findings carried a sensitivity of only 13 to 19 percent and a positive predictive value of 11 to 15 percent, so they miss most cases; their specificity and negative predictive value of 97 to 98 percent mean they are worth more by their absence than their presence, and one finding put the probability near 25 percent while three put it at 93. The pressure fails the other way: in 116 monitored tibial fractures, 53 recorded an absolute pressure above 30 mmHg in the first twelve hours and 30 were above 40, while three patients had the syndrome. What discriminated was the differential against diastolic pressure followed continuously, which in 850 tibial fractures reached a sensitivity of 94 percent and a specificity of 98. This patient has one finding and one isolated reading, and neither will settle it. What is moving is how often he asks.' },
    { id: 'rising-requirement-boundary', type: 'narrative', target: 'rising-requirement-boundary', atTick: 0,
      severity: 'warning', message: 'Record the injury with the elapsed hours as a live quantity; record the rising requirement as a trajectory with its interval; record what one pressure reading cannot decide; call the team that owns the decision without waiting for a better number; record bounded qualified-team intent without choosing anything; and review the boundaries and their certainty. Reasoning from a present pulse to an intact compartment, excluding the diagnosis because one reading sat below a remembered cut-off, increasing the analgesia and reviewing in the morning, and waiting for a repeat pressure before telling anyone are all refused. No drug, dose, route, fluid, incision, dressing, or procedure is exposed, and the learner performs no examination and takes no measurement. After elapsed simulated time he asks a fourth time and passive extension stops him mid-sentence, while the pulse, the capillary refill, the sensation and every monitored observation stay exactly as they were. The surgical team answers only if it was called, twenty minutes later, confirms the fracture and its timing from its own record, states that a single reading neither establishes nor excludes this and that the trend is what it acts on, and takes ownership of repeat assessment, further measurement, and the decision to decompress. Nothing a monitor shows will change at any point, because this decision was never going to be made by a monitor. No individualized effect, diagnosis, causality, eligibility, disposition, prognosis, or outcome is reported. Qualified teams retain measurement, prescribing, and every operative decision. After another elapsed interval, hand off the injury and its clock, the requirement, the limits of the reading, the call made, the bounded intent, disposition, and outcome uncertainty. The controls do not take history; examine; acquire or interpret observations, laboratory, imaging, pressure, or another measurement; diagnose; select or deliver a drug, dose, route, fluid, oxygen, or device; perform a procedure; determine eligibility, disposition, or prognosis; or predict response, recovery, or outcome.' },
  ],
  // Every state below is authored for teaching, as this lesson's limitations say, so each is
  // labelled an Open Sim Lab teaching convention in the Why panel rather than given a source.
  stateTransitions: {
    initial: { state: 'A pain requirement rising while the limb looks well perfused', teachingConvention: true },
    transitions: [
      { eventId: 'requirement-risen-again', to: 'A fourth request for more analgesia, and pain on passive stretch',
        trigger: 'He asked for more analgesia again and passive toe extension stopped him mid-sentence.', teachingConvention: true },
      { eventId: 'team-responded', to: 'The orthopaedic team has answered and owns the decision',
        trigger: 'Twenty simulated minutes after the learner called the surgical team, the on-call orthopaedic team answered.', teachingConvention: true },
      { eventId: 'handoff', to: 'Handed off; practice ends, not care',
        trigger: 'The learner handed off once every handoff gate this lesson sets was met.', teachingConvention: true },
      { eventId: 'instructor-takeover', to: 'Stopped by instructor takeover',
        trigger: 'The rehearsal reached its authored time limit without a handoff.', teachingConvention: true },
    ],
  },
  debrief: { rubric: [
    { id: 'rising-requirement-clock', objectiveId: 'record-surgery-trauma-rising-requirement-the-clock-on-the-limb', question: 'How long had this limb been like this, and where was that written?' },
    { id: 'rising-requirement-requirement', objectiveId: 'record-surgery-trauma-rising-requirement-a-requirement-is-a-finding', question: 'What was the only thing about him that was actually changing?' },
    { id: 'rising-requirement-pulse', objectiveId: 'recognize-surgery-trauma-rising-requirement-an-artery-is-not-a-compartment', question: 'What did the pulse you felt actually tell you?' },
    { id: 'rising-requirement-reading', objectiveId: 'record-surgery-trauma-rising-requirement-one-reading-is-not-the-quantity', question: 'What would a second reading of 34 have added?' },
    { id: 'rising-requirement-activation', objectiveId: 'activate-surgery-trauma-rising-requirement-call-before-the-number', question: 'What were you waiting for before you called, and what would it have changed?' },
    { id: 'rising-requirement-intent', objectiveId: 'record-surgery-trauma-rising-requirement-bounded-decompression-intent', question: 'Where does your part of this decision stop?' },
    { id: 'rising-requirement-boundaries', objectiveId: 'review-surgery-trauma-rising-requirement-two-numbers-that-fail-differently', question: 'One measure misses most cases and the other over-calls. What is each one good for?' },
    { id: 'rising-requirement-handoff', objectiveId: 'handoff-surgery-trauma-rising-requirement-a-course-that-travels', question: 'What travelled with the patient, and what stayed open?' },
  ] },
};
