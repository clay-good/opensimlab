/**
 * Surgery and trauma concept explainers
 * (knowledge-layer → the minimum knowledge set).
 *
 * Six concepts, each the reasoning behind a recurring mistake in this module's
 * labs, under 250 words with a caption, a source, a stated simplification, and
 * the lesson that demonstrates it.
 *
 * This module's lessons are about the surgical patient who never declares
 * himself: a result, a chart or a label that is read as answering a question it
 * cannot answer. These keep that voice. Every one explains; none names a drug,
 * a dose, an investigation to order or a threshold to act on.
 */

import { UNSIGNED_REVIEW, type Explainer } from '@platform/knowledge/explainer';

export const SURGERY_TRAUMA_EXPLAINERS: readonly Explainer[] = [
  {
    id: 'a-negative-scan-is-not-a-no',
    maturity: 'preview',
    title: 'A negative scan is not a no',
    body:
      'After a bowel anastomosis, a scan reported as showing no leak feels like an answer. It is '
      + 'a test result with a sensitivity, and for this question the sensitivity is modest: '
      + 'published series have found that a meaningful share of leaks were present on a scan read '
      + 'as negative.\n\n'
      + 'What a negative report does is lower the probability. How far it lowers it depends on '
      + 'how likely a leak was before the scan, and a patient whose recovery has stopped following '
      + 'the course the operation predicted was never at a low prior.\n\n'
      + 'The bedside signs do not rescue the situation either. Fast heart rates and fast breathing '
      + 'are common after bowel surgery whether or not anything has gone wrong, so each one on its '
      + 'own predicts a leak poorly.\n\n'
      + 'The harm in these series sat in the delay. Patients whose leak was missed on imaging were '
      + 'taken back later, and that interval is where the deaths concentrated.\n\n'
      + 'So the useful question is not what the scan said but whether the patient is doing what '
      + 'this operation should have them doing by now, and who decides what happens if they are '
      + 'not.\n\n'
      + 'The negative-scan lab holds a patient on the fifth day with a reassuring report and a '
      + 'recovery that has quietly stalled.',
    diagram: {
      kind: 'compensation-curve',
      caption: 'A negative report lowers the probability of a leak; it cannot bring a high prior to zero.',
    },
    showMe: { scenarioId: 'negative-scan-a-scan-that-cannot-say-no' },
    reflects: 'Kornmann et al., Beware of false-negative CT scan for anastomotic leakage after colonic surgery, International Journal of Colorectal Disease 2014 (PMID 24356897); Marres et al., Colorectal anastomotic leak: delay in reintervention after false-negative computed tomography scan is a reason for concern, Techniques in Coloproctology 2017 (PMID 28929306); and Erb, Hyman and Osler, Abnormal vital signs are common after bowel resection and do not predict anastomotic leak, Journal of the American College of Surgeons 2014 (PMID 24680576).',
    simplifies:
      'States that the scan has a false-negative rate and gives neither figure as the value: the '
      + 'two series differ, and both depend on the leak rate they were measured in. No imaging '
      + 'protocol, timing or criterion for returning to theatre is implied.',
    review: {
      ...UNSIGNED_REVIEW,
      sources: [
        'Kornmann VN, van Ramshorst B, Smits AB, Bollen TL, Boerma D. Beware of false-negative CT scan for anastomotic leakage after colonic surgery. Int J Colorectal Dis. 2014;29(4):445-51. PMID 24356897.',
        'Marres CCM, van de Ven AWH, Leijssen LGJ, Verbeek PCM, Bemelman WA, Buskens CJ. Colorectal anastomotic leak: delay in reintervention after false-negative computed tomography scan is a reason for concern. Tech Coloproctol. 2017;21(9):709-714. PMID 28929306.',
        'Erb L, Hyman NH, Osler T. Abnormal vital signs are common after bowel resection and do not predict anastomotic leak. J Am Coll Surg. 2014;218(6):1195-9. PMID 24680576.',
      ],
    },
  },
  {
    id: 'a-finding-that-is-more-use-absent',
    maturity: 'preview',
    title: 'A finding that is more use absent than present',
    body:
      'Compartment syndrome after a limb fracture is taught as a list of signs, and the list '
      + 'invites counting. The difficulty is that each sign is poor at confirming the condition and '
      + 'good at making it less likely. When the classic findings were pooled, each one present on '
      + 'its own was usually wrong, while their absence was reassuring. The signs that are said to '
      + 'clinch the diagnosis tend to arrive late, after the damage they mark.\n\n'
      + 'That leaves one early, moving signal in an awake patient: pain that is more than the '
      + 'injury should produce, and that keeps needing more to control. It is easy to read that as '
      + 'a pain problem, to be answered by better analgesia, when the rising need is itself the '
      + 'finding.\n\n'
      + 'A measured compartment pressure helps in a way the signs do not, but a single absolute '
      + 'number misleads as well. Many patients with fractured legs run high pressures and recover '
      + 'without an operation; it is the pressure against the patient’s own blood pressure, '
      + 'and its trend, that carries meaning.\n\n'
      + 'So the record that matters is the trajectory: how often he is asking, and whether the '
      + 'team who own the limb know that the asking has changed.\n\n'
      + 'The rising-requirement lab holds a limb whose only moving finding is the request.',
    diagram: {
      kind: 'compensation-curve',
      caption: 'The classic signs exclude better than they confirm; the early signal is a requirement that keeps rising.',
    },
    showMe: { scenarioId: 'rising-requirement-a-number-that-under-calls' },
    reflects: 'Ulmer, The clinical diagnosis of compartment syndrome of the lower leg: are clinical findings predictive of the disorder?, Journal of Orthopaedic Trauma 2002, and McQueen and Court-Brown, Compartment monitoring in tibial fractures: the pressure threshold for decompression, Journal of Bone and Joint Surgery 1996.',
    simplifies:
      'Gives no pressure, differential or sign count that would decide anything, and says nothing '
      + 'about which patients should be monitored or how. Whether a limb is decompressed is a '
      + 'decision for the team that owns it.',
    review: {
      ...UNSIGNED_REVIEW,
      sources: [
        'Ulmer T. The clinical diagnosis of compartment syndrome of the lower leg: are clinical findings predictive of the disorder? J Orthop Trauma. 2002;16(8):572-7.',
        'McQueen MM, Court-Brown CM. Compartment monitoring in tibial fractures. The pressure threshold for decompression. J Bone Joint Surg Br. 1996;78(1):99-104.',
      ],
    },
  },
  {
    id: 'comfortable-at-rest-measures-rest',
    maturity: 'preview',
    title: 'Comfortable at rest measures rest',
    body:
      'An older patient with a few broken ribs is often lying quietly with a normal chart. Every '
      + 'one of those observations was taken while she was doing no work, and rib fractures are an '
      + 'injury of work: of the deep breath, the cough and getting up.\n\n'
      + 'The danger they carry in older patients is not in the first hours. It is in the days '
      + 'after, when shallow breathing and an unproductive cough leave the lung bases unexpanded, '
      + 'and pneumonia and respiratory failure follow. Registry series have found older patients '
      + 'faring considerably worse than younger ones with the same number of fractures and the '
      + 'same injury score, and each additional broken rib adding to that risk.\n\n'
      + 'So a normal set of observations at rest answers a narrower question than it seems to. It '
      + 'says she is not in difficulty lying still. It does not say she can take the breath, or '
      + 'clear the cough, that will keep her out of difficulty on the third day.\n\n'
      + 'The useful record names what was measured and what was not: whether a full breath, a '
      + 'cough and getting out of bed were asked for and seen, and what happened.\n\n'
      + 'The quiet-chest lab holds that gap, with a comfortable patient and a chart that was '
      + 'measuring somebody lying still.',
    diagram: {
      kind: 'compensation-curve',
      caption: 'Observations at rest show the reserve she is not using; the risk sits in the breath and the cough.',
    },
    showMe: { scenarioId: 'quiet-chest-an-injury-whose-severity-is-not-yet-visible' },
    reflects: 'Bulger et al., Rib fractures in the elderly, Journal of Trauma 2000, and Bergeron et al., Elderly trauma patients with rib fractures are at greater risk of death and pneumonia, Journal of Trauma 2003.',
    simplifies:
      'Treats age as the single risk modifier and states no fracture count, score or age at which '
      + 'anything changes. Analgesic technique, including whether a regional block helps, is not '
      + 'addressed, and the published comparisons of it are inconclusive.',
    review: {
      ...UNSIGNED_REVIEW,
      sources: [
        'Bulger EM, Arneson MA, Mock CN, Jurkovich GJ. Rib fractures in the elderly. J Trauma. 2000;48(6):1040-6.',
        'Bergeron E, Lavoie A, Clas D, et al. Elderly trauma patients with rib fractures are at greater risk of death and pneumonia. J Trauma. 2003;54(3):478-85.',
      ],
    },
  },
  {
    id: 'a-response-that-does-not-last',
    maturity: 'preview',
    title: 'A response that does not last is an answer',
    body:
      'An injured patient who is hypotensive is given volume and the pressure comes up. It is '
      + 'tempting to read that as stabilisation, and to use the time it buys for the next scan or '
      + 'the next opinion.\n\n'
      + 'A pressure that rises with volume and then drifts back down is telling a different story. '
      + 'Something is still being lost, and the volume is refilling a container that is still '
      + 'leaking. The transient rise is not a recovery; it is a measurement of the rate at which the '
      + 'patient is bleeding against the rate at which they are being refilled.\n\n'
      + 'That reframes the minutes. Registry reviews of hypotensive patients with abdominal or '
      + 'torso injuries have found the chance of death climbing with the time between arrival and '
      + 'the operation that stops the bleeding. Those figures are retrospective and argue with '
      + 'each other about how steep the climb is, but none of them describes waiting as neutral.\n\n'
      + 'The pull in the other direction is real: imaging in the resuscitation room has been '
      + 'associated with better survival in blunt trauma, and wanting to know where the bleeding is '
      + 'before committing to an operation is reasonable.\n\n'
      + 'The transient-response lab holds that tension, with a pressure that answers volume and '
      + 'falls again.',
    diagram: {
      kind: 'compensation-curve',
      caption: 'Each rise that falls back measures ongoing loss against refilling; it is not a return to stability.',
    },
    showMe: { scenarioId: 'transient-response-a-patient-who-will-not-stay-up' },
    reflects: 'Clarke et al., Time to laparotomy for intra-abdominal bleeding from trauma does affect survival for delays up to 90 minutes, Journal of Trauma 2002; Meizoso et al., Effect of time to operation on mortality for hypotensive patients with gunshot wounds to the torso, Journal of Trauma and Acute Care Surgery 2016; and Huber-Wagner et al., Effect of whole-body CT during trauma resuscitation on survival, Lancet 2009.',
    simplifies:
      'Describes the response pattern without a pressure, a volume or a time that would classify '
      + 'it. Whether a patient goes to imaging or to theatre is a decision for the trauma team, and '
      + 'the retrospective figures quoted are not transferred to any individual.',
    review: {
      ...UNSIGNED_REVIEW,
      sources: [
        'Clarke JR, Trooskin SZ, Doshi PJ, Greenwald L, Mode CJ. Time to laparotomy for intra-abdominal bleeding from trauma does affect survival for delays up to 90 minutes. J Trauma. 2002;52(3):420-5.',
        'Meizoso JP, Ray JJ, Karcutskie CA 4th, et al. Effect of time to operation on mortality for hypotensive patients with gunshot wounds to the torso: The golden 10 minutes. J Trauma Acute Care Surg. 2016;81(4):685-91.',
        'Huber-Wagner S, Lefering R, Qvick LM, et al. Effect of whole-body CT during trauma resuscitation on survival: a retrospective, multicentre study. Lancet. 2009;373(9673):1455-61.',
      ],
    },
  },
  {
    id: 'a-survey-is-unfinished-until-the-patient-can-answer',
    maturity: 'preview',
    title: 'A survey is unfinished until the patient can answer',
    body:
      'The first examinations of an injured patient happen when they are least able to help: '
      + 'intoxicated, head-injured, sedated, or distracted by the worst injury. Pain is how most '
      + 'injuries announce themselves, and a patient who cannot report pain cannot announce them.\n\n'
      + 'That is why injuries are missed in a predictable place. When every admitted trauma '
      + 'patient was re-examined once they were awake and about to walk, one prospective series '
      + 'found missed injuries in close to one patient in ten, several times what the registry had '
      + 'recorded, and most were limb fractures in patients whose consciousness had been altered.\n\n'
      + 'So a survey done on a patient who could not be asked is not complete; it is complete for '
      + 'now, and the record should say so: which parts could not be assessed, and why.\n\n'
      + 'It is worth being honest about the limits of the fix. Formalising the repeat examination '
      + 'made it happen more often in one before-and-after series, without reducing the number of '
      + 'injuries missed. A step can be worth doing because it is the only point at which the '
      + 'patient can take part, even when its benefit has not been shown.\n\n'
      + 'The unfinished-survey lab holds a patient who cannot yet be asked.',
    diagram: {
      kind: 'compensation-curve',
      caption: 'Injuries are missed where the patient could not report pain; the survey stays open until they can.',
    },
    showMe: { scenarioId: 'unfinished-survey-a-patient-who-cannot-be-asked' },
    reflects: 'Enderson et al., The tertiary trauma survey: a prospective study of missed injury, Journal of Trauma 1990, and Keijzers et al., A prospective evaluation of missed injuries in trauma patients, before and after formalising the trauma tertiary survey, World Journal of Surgery 2014.',
    simplifies:
      'Uses one prospective series for the size of the problem, and its rate came from a single '
      + 'centre in 1990. What a repeat examination includes, when it is done and who does it are '
      + 'set locally and are not described here.',
    review: {
      ...UNSIGNED_REVIEW,
      sources: [
        'Enderson BL, Reath DB, Meadors J, Dallas W, DeBoo JM, Maull KI. The tertiary trauma survey: a prospective study of missed injury. J Trauma. 1990;30(6):666-9.',
        'Keijzers GB, Campbell D, Hooper J, et al. A prospective evaluation of missed injuries in trauma patients, before and after formalising the trauma tertiary survey. World J Surg. 2014;38(1):222-32.',
      ],
    },
  },
  {
    id: 'a-label-explains-without-excluding',
    maturity: 'preview',
    title: 'A label explains without excluding',
    body:
      'A man with an intellectual disability arrives rocking, holding his abdomen and not eating. '
      + 'His record carries a long-standing diagnosis that accounts for all of it, and the '
      + 'diagnosis is probably still true.\n\n'
      + 'That is the trap. A true label that could explain today’s picture is very good at '
      + 'ending the search, and very poor at ruling anything out. Constipation and a surgical '
      + 'abdomen can sit in the same patient. Attributing new symptoms to a known condition, or to '
      + 'the disability itself, has a name — diagnostic overshadowing — and inquiries into '
      + 'premature deaths among people with intellectual disabilities have found deaths from '
      + 'causes that better care could have changed far more often than in comparable patients.\n\n'
      + 'Two things help. The first is a comparison: somebody who knows the patient well can say '
      + 'whether this is how he usually is, and their account belongs in the record with their '
      + 'name on it. The second is to record an examination that has not yet happened as not yet '
      + 'happened, with the adjustments it would need, rather than as impossible.\n\n'
      + 'Neither disputes the diagnosis. Both stop it from doing work it cannot do.\n\n'
      + 'The known-label lab holds a true diagnosis that explains everything and excludes nothing.',
    diagram: {
      kind: 'compensation-curve',
      caption: 'The label can account for the picture; it cannot rule out what else could produce it.',
    },
    showMe: { scenarioId: 'known-label-an-explanation-that-excludes-nothing' },
    reflects: 'Heslop et al., The Confidential Inquiry into premature deaths of people with intellectual disabilities in the UK: a population-based study, Lancet 2014, and Lee, Herrieven and Harrower, Health inequalities for people with learning disabilities, British Journal of Hospital Medicine 2024.',
    simplifies:
      'Uses one inquiry for the size of the harm, from one region of England. How an examination '
      + 'is adapted, and how capacity and consent are handled, are matters for the team and the '
      + 'patient’s own supporters and are not described here.',
    review: {
      ...UNSIGNED_REVIEW,
      sources: [
        'Heslop P, Blair PS, Fleming P, Hoghton M, Marriott A, Russ L. The Confidential Inquiry into premature deaths of people with intellectual disabilities in the UK: a population-based study. Lancet. 2014;383(9920):889-95.',
        'Lee AC, Herrieven E, Harrower NA. Health inequalities for people with learning disabilities: why it matters and what emergency physicians need to know. Br J Hosp Med (Lond). 2024;85(2):1-7.',
      ],
    },
  },
];
