# Implementation plan: knowledge layer for every module

## 1. Why panel across fidelity classes

- [x] Extend the Why panel data contract with a per-fidelity-class explanation source: ranked
  contributors (closed loop), transition record (state transition), branch record (branching).
  Before this the choice was implicit: the cockpit passed a transition record when a lesson had a
  table, and the problem report decided the class with its own `moduleId === 'anesthesia'` test.
  Now `WhySource` (`src/modules/anesthesia/ui/why-source.ts`) is a union keyed by fidelity class,
  `whySource` is the one place that builds it, and the panel takes nothing else.
  `fidelityClassOf` gives a module's class, and the problem report now uses it too.
  `tests/unit/why-source.test.ts` resolves all 256 lessons: 39 closed loop, 217 state transition,
  0 branching. Each lesson's class matches what the published completion audit says, and no
  closed-loop lesson has a table the panel would ignore. Every state the panel can show has a
  name, an authority, and a cause after the opening state. Every contributor the 39 closed-loop
  lessons rank in their first 300 ticks has a label, a share and a vital tile.
  No lesson in the catalogue is a branching encounter, so none exercises the branch record. The
  record has what the spec names: the branch, the decision or omission that selected it and its
  tick, and the consequence with its authority. The panel renders it, and
  `tests/ui/why-panel.test.tsx` checks that on a record written for the test. An omission reads as
  what was not recorded by the threshold, never as the learner failing. In a blind draw the
  branch, the expected step and the consequence wait for the debrief. `whySource` refuses a
  branching lesson for now: there is no branch table in the scenario schema to read from, and
  adding one waits on the first branching lesson.
  What learners see has not changed. One thing to know: 23 state-transition lessons run
  physiology underneath. In the first 300 ticks with no learner action that is 17 of critical
  care's 24, 3 in emergency medicine, 2 in surgery and trauma and 1 in respiratory medicine. The
  panel still ranks those contributors below the transition record, as it did before, unless the
  lesson has its own authored explanation. Whether they belong there is a content decision this
  item leaves open.
- [x] Require every `state_transition` scenario to declare a transition table with source
  locators and a teaching-convention flag; fail the catalog gate on a transition without a source
  or a flag.
  Done, 217 of 217 (see the last paragraph). The contract is `Scenario.stateTransitions` (`initial` plus
  `transitions`, each row an engine event id, the state it enters, its trigger, and exactly one
  of `sourceLocator` or `teachingConvention: true`). `validateScenario` refuses a row or opening
  state with neither or both, a duplicated event, and over-long text. The state a transition
  left is not declared: the order depends on the learner, so the panel reads it from the run.
  The Why panel shows the record (`src/modules/anesthesia/ui/transition-record.ts`). Every
  lesson that runs in its own lesson class declares a table: surgery and trauma (10), infectious
  disease (10), nursing (9), oncology (11), endocrine (10 of 12) and renal (12). Authored states
  carry the convention label, as each lesson's limitations say they are authored; three
  infectious-disease rows cite a source because the change is a published rule (the NICE one-hour
  and Surviving Sepsis three-hour antimicrobial ceilings, and the archived IDSA imaging
  criterion). Laboratory values that drift without being requested are not logged, so the panel
  does not name them either, which keeps it inside the reveal rule.
  `tests/unit/state-transition-why.test.ts` checks each table names only events its lesson emits
  and every state-changing one (timed, and every action that calls `change()`, failing if one is
  not followed by its emit), that a cited source is one the scenario declares, and follows one
  lesson through the real engine to the handoff and to the instructor takeover.
  Lessons the shared engine runs itself log their steps in the same `<lesson>-<event>-<tick>`
  shape, so the panel already reads them; cardiology's AF with rapid response is the proof
  (the test requires its table to match every non-refusal id the engine logs for it, and runs
  its expert path through the real engine).
  The maintainer raised the precache ceiling from 2,048 to 2,176 KB on December 12, 2026, and the
  other 152 engine-run lessons now declare tables (every one but two): 215 of 217. Their rows come from the engine,
  not from guesswork: a lesson's states are the non-refusal ids its own `case` block logs, plus
  ids under the same stem logged outside every other lesson's block (a timed seizure onset).
  "Not selected" entries are refusals by another name; each ends "Nothing changed." Where the
  accepted action is one of the lesson's objectives, the row names it (`objectiveId`) and the
  panel shows that objective's statement as what moved it; otherwise the row writes the accepted
  action out. Every state is a teaching convention, and opens from a generic "before any step".
  The test derives each lesson's block and stem from `engine.ts` and requires the table to match
  it exactly, runs neonatal apnea's expert path through the real engine, and pins the two
  lessons without a table: persistent VF and PEA arrest, whose steps are the shared, unprefixed
  arrest actions (`defibrillation`, `rosc`) that `bad-defibrillation` also ends with, so naming
  them needs a resolver rule that tells a lesson's step from a refused one. That is the last
  part of this item; the state names are terse, taken from the logged ids, and are worth a
  clinical read before review.
  Both now declare one, so every state-transition lesson does (217 of 217), and the test fails
  on any that does not. The resolver rule is that an entry whose id starts `bad-` never fires a
  row: every refusal the shared engine logs starts that way, and no table names one. Each row
  names the whole shared id (`rhythm-<timeline event>`, `chest-compressions-start`/`-stop`,
  `cardiac-arrest-epinephrine`, `defibrillation`, and `rosc` for VF). A shock that does not
  convert also logs `defibrillation`, so that row states the shock and leaves the logged line to
  say whether it converted; only `rosc` is credited to the defibrillation objective. The test
  drives all three reference paths of each lesson through the real engine. Every resuscitation,
  rhythm or drug id the run logs must be a row, and every row but the compression pause must be
  reached. The expert record must land where the run did, and a refused `bad-defibrillation`
  must move nothing.
- [x] Gate the panel behind reveal conditions: it names only observed evidence before reveal.
  The one surface with a reveal condition is the blind draw, whose reveal is the debrief (no
  lesson declares an earlier one; in an ordinary session the title has already named the lesson).
  There the cockpit passes `withheld` to the panel. The transition section keeps only what the
  learner already saw, the last logged line and its time, plus whether the change is a teaching
  convention or rests on a source; it holds back the state names, the trigger, the objective it
  quotes and the source locator, since all of these can name the condition. A lesson's own
  authored explanation waits for the debrief too. Seven closed-loop contributors name a hidden
  cause (`HIDDEN_CAUSE_TERMS`: the anaphylaxis, hypermetabolic and local-anesthetic-toxicity
  terms). The panel still ranks them, but shows a neutral label and no explainer link, because
  an explainer's title would name the cause. Treatment terms stay named, because they only follow
  the learner's own action.
- [x] Test over the full catalog that every reachable state answers "why" with a source or a
  convention label, and that no hidden-diagnosis term appears before reveal.
  `tests/ui/why-panel-withheld.test.tsx` fires every row of all 217 transition tables (more than
  1,000) plus each opening state. Rendered withheld, each must show its convention or source line
  and the observed log line, and must name no state, trigger, objective, source locator or title
  of its lesson. Rendered normally, it must still name them. The test also ranks every
  hidden-cause term and checks that neither its label nor its explainer's title appears.
  Not covered: the log line itself, which
  the learner has already seen. Whether log lines name a lesson is the blind draw's open
  session-half test (deliberate-practice-loop).

## 2. Knowledge sets per module

- [x] Add a `knowledge` declaration to the module contract: explainers, cards, Why templates.
  `src/platform/knowledge/knowledge-sets.ts` declares one set per available module. Each module's
  explainers now come from `src/platform/knowledge/explainer-registry.ts`, so authoring a set is
  the whole of declaring one. A module that has authored none is declared empty rather than left
  out, so the gap is a stated fact the gate can count.
- [x] Author at least six explainers per module (fifteen modules × six = ninety minimum), each
  ≤ 250 words with one diagram, one source locator, maturity, and a resolving "show me".
  All sixteen modules are at the floor: anesthesia's ten, emergency medicine's six
  (`src/modules/emergency-medicine/content/explainers.ts`) — perfusion against pressure, the
  tension pneumothorax as an obstruction to filling, calcium as protection rather than treatment,
  fluid and vasopressor as one decision, compressions as what makes a shock work, and
  compensation hiding a bleeding patient. Each cites a source already in the register and names
  the lesson that demonstrates it.
  Critical care's six (`src/modules/critical-care/content/explainers.ts`) follow the same rules:
  lung protection trading the gas numbers for the lung, auto-PEEP as a timing problem that
  imitates other diagnoses, the right ventricle's afterload sensitivity and the septal loop,
  dyssynchrony as two clocks disagreeing, oxygenation against ventilation, and intubation
  removing the compensation that was holding the pressure up. Each cites the publications the
  lesson it points at already declares. Cardiology's six
  (`src/modules/cardiology/content/explainers.ts`) do the same: electrical capture against a
  pulse, wide and regular as ventricular until shown otherwise, fast atrial fibrillation as a
  symptom of the illness, the right ventricular infarct's dependence on the preload a nitrate
  removes, torsades as a repolarisation problem, and the hypertensive emergency defined by the
  organ rather than the number. Respiratory medicine's six
  (`src/modules/respiratory-medicine/content/explainers.ts`) close that group: oxygen prescribed
  to a range with two edges, noninvasive support needing a deadline and a stopping rule, what
  high-flow oxygen does besides supply oxygen, the quiet chest in asthma, the tracheostomy
  patient's one airway or two, and neuromuscular weakness as a pump failure the saturation does
  not track. Pediatrics' six (`src/modules/pediatrics/content/explainers.ts`) are the fifth
  module's: children compensating until they do not, the bradycardic child as a hypoxic child,
  the work of breathing as the measurement the saturation is not, stridor and wheeze naming
  different airways, the brain setting the pace in childhood ketoacidosis, and the glucose check
  in every fitting child. Neurology's six (`src/modules/neurology/content/explainers.ts`) are the
  sixth module's: posterior circulation stroke hiding behind ordinary symptoms, intracranial
  pressure as a cliff rather than a slope, the seizure that is invisible, the waiting that is the
  harm in suspected meningitis, delirium as a symptom whose quiet form is missed, and cord
  compression as a window that closes. Toxicology's six
  (`src/modules/toxicology/content/explainers.ts`) are the seventh module's: the acetaminophen
  clock rather than the symptoms, the oximeter that cannot see carbon monoxide, the falling
  salicylate that is not improvement, sodium-channel blockade read on the ECG, toxidromes sorted
  by the autonomic pattern, and the potassium as the signal in acute digoxin poisoning.
  Obstetrics' six (`src/modules/obstetrics/content/explainers.ts`) are the eighth module's:
  obstetric blood loss underestimated twice over, the eclamptic seizure that is not treated like
  an ordinary one, pregnancy changing the arrest and its clock, shoulder dystocia as a rehearsed
  sequence rather than an effort, cord prolapse as a perfusion emergency whose holding actions
  only buy time, and magnesium monitored on the patient rather than on a level.
  Neonatology's six (`src/modules/neonatology/content/explainers.ts`) are the ninth module's:
  almost every newborn emergency being the lungs, correcting the ventilation before adding
  anything, how fast a newborn cools and by which route, newborn glucose having no single number,
  sepsis presenting as a change in behaviour, and the handoff that has to carry the negatives and
  the timings. Endocrine and metabolic's six
  (`src/modules/endocrine-metabolic/content/explainers.ts`) are the tenth module's: the sample
  that waits while treatment does not in adrenal crisis, ketoacidosis resolving on the ketones
  rather than the glucose, the hyperosmolar state as a water problem on a slow clock, the
  non-negotiable speed limit on sodium correction, the glucocorticoid before the thyroid hormone
  in myxoedema coma, and refeeding moving electrolytes into cells. Renal and electrolyte's six
  (`src/modules/renal-electrolyte/content/explainers.ts`) are the eleventh module's, and they
  keep that module's voice about numbers that mislead: magnesium gating potassium repletion while
  its own serum value is weak, total calcium misleading exactly where it is used most, a rise
  after an exposure attributing nothing by itself, an estimated filtration rate as an inference
  about muscle, a surrogate that is not the outcome, and the creatine kinase that does not carry
  the risk. Infectious disease's six
  (`src/modules/infectious-disease/content/explainers.ts`) are the twelfth module's, in that
  module's voice about definitions asked to do what they were not built for: a score answering
  the question it was derived for, a rule-in score that cannot exclude, a definition with no
  truth value until the treatment has happened, the tiered antimicrobial clock, two guidelines
  disagreeing on imaging while both stand, and the missing signs of infection in neutropenia.
  Medical-surgical nursing's six (`src/modules/medical-surgical-nursing/content/explainers.ts`)
  are the thirteenth module's: a respiratory rate that has to be counted to mean anything, a low
  score that does not exclude, the call rather than the chart as where escalation systems fail, a
  behavioural pain score that is not an intensity score, the scoring scale that has to match the
  prescribed oxygen target, and the contingency that is lost when it is not said aloud.
  Oncology's six (`src/modules/oncology/content/explainers.ts`) are the fourteenth module's, in
  its voice about labels and base rates: a laboratory syndrome that is not the syndrome, a base
  rate that is not a threshold for action, a rule written for a database rather than a patient, a
  label that fits too easily and stops the search, a negative genetic test that covers only what
  it tested for, and a prognosis that is answered optimistically. Surgery and trauma's six
  (`src/modules/surgery-trauma/content/explainers.ts`) close the set, in its voice about the
  patient who never declares himself: a negative scan that is not a no, a finding that is more use
  absent than present, comfortable at rest as a measure of rest, a response that does not last as
  an answer, a survey that is unfinished until the patient can answer, and a label that explains
  without excluding.
  What made this possible is that the contract and the registry are no longer anesthesia's: the
  types live in `src/platform/knowledge/explainer.ts`, every governance and review surface reads
  the registry, and the cockpit's Learn tab lists the running module's own set rather than
  anesthesia's in all sixteen. The same per-explainer rules are enforced over the whole registry
  by `tests/unit/explainer-registry.test.ts`.
- [ ] Author intervention cards for every shared-formulary agent in every module; link cards to
  model detail where a published model exists.
  Measured, and the card half is smaller than it reads: today every formulary agent in the
  catalogue already has a card. The fifteen state-transition modules declare no drug formulary,
  so they have no shared-formulary agents, and every anesthesia agent has one.
  `tests/unit/knowledge-sets.test.ts` pins that, so a new agent without a card is seen. Cards for
  the non-drug interventions the design names (fluid bolus, blood component, oxygen by device,
  pacing) wait on those modules declaring them as formulary agents.
- [x] Catalog gate: explainer floor, dangling "show me", agent without a card, card text failing
  the safety-scope rule.
  `npm run gate` reports all four on every run: modules below the six-explainer floor, formulary
  agents without a card, any "show me" outside its own module, and any explainer or card whose
  text instructs a dose (today: 0 of 16, none, none, none). The last uses the same rule the
  publication gate applies to an explanation's body (`instructsADose` in
  `src/platform/governance/publication.ts`), but reads every string an item carries, so a dose
  instruction in a card's `watchFor` or an explainer's `simplifies` is caught too. The gate
  script reports; `tests/unit/knowledge-sets.test.ts` is what blocks, by requiring every available
  module to show no gap of any of the four kinds, now that the last module reached the floor.
  Dangling "show me" is also checked at depth: `tests/unit/explainer-show-me.test.ts` fails when
  an explainer's lesson does not exist or its sandbox state is one the sandbox would refuse.
- [x] List knowledge items on the review-status page by module with maturity labels.
  `/review-status` has a table of explainers and intervention cards for every available module,
  with each maturity present and its count, and "None yet" where a module has none. Every module
  is listed so a zero is stated rather than implied by absence. Today that is anesthesia's
  explainers and cards, six explainers each for emergency medicine, critical care, cardiology,
  respiratory medicine, pediatrics, neurology, toxicology, obstetrics, neonatology and
  endocrine/metabolic, renal/electrolyte, infectious disease, medical-surgical nursing,
  oncology, and surgery and trauma, and no row of "None yet" for explainers
  (`tests/unit/knowledge-by-module.test.ts`).

## 3. Sandbox

- [x] Build the pharmacology sandbox as the capability specifies: any modeled drug, any in-envelope
  preset, hold/vary one covariate, overlay curves, envelope enforcement.
  Done: `tests/unit/pharmacology-sandbox.test.ts` and `tests/ui/sandbox-route.test.tsx` ("Scenario:
  A learner can isolate one variable"); all six registry models had an offered dose when ticked.
  Built. The page is `/anesthesia/sandbox`, linked from the
  anesthesia lesson index. It has two SVG plots and a table that doubles as their key and
  carries the numbers for anyone not reading the plots. It lives under the anesthesia module and
  loads lazily from that chunk, and it is left out of the first-visit precache like the
  facilitator guide, because a noindex page cannot open offline on a first visit anyway.
  Getting it in without growing every lesson took one structural change. The envelope evaluator
  imported the whole model registry for a single constant, which tied it to a chunk every lesson
  loads, so `MODEL_SET_REVISION` now lives in `pharmacology/model-set.ts`. The cockpit graph stays
  at 573.8 KB gz against its 575 KB guard (573.3 before). Checked in headless Chrome on a plain
  static host: no console errors, the curves draw, and the URL follows the controls.
  `src/modules/anesthesia/sandbox/pharmacology-sandbox.ts`
  gives one bolus to one patient and returns plasma and effect-site curves sampled every 10 s,
  exact at each sample. It can also hold the bolus and vary age or weight across 2 to 4 values,
  each curve carrying its model's envelope verdict. An out-of-range curve is still drawn and labelled,
  as in a scenario. Every input comes from the catalogue, so nothing typed can describe a real
  patient: the 34 distinct patients the anaesthesia lessons author, the absolute bolus doses their
  formularies offer, and for a varied covariate only values some authored patient has.
  `tests/unit/pharmacology-sandbox.test.ts` checks the spec's own example: the same bolus under
  Schnider gives an older patient a higher early plasma concentration.
  Per-kilogram doses are offered too, which is what brought rocuronium in: no lesson gives it as an
  absolute dose. A per-kilogram dose is converted once, by the chosen patient's weight, and that
  absolute amount goes to every compared curve. Converting per curve would vary the dose along
  with weight and stop isolating one variable, and the page says so beside the conversion.
- [ ] Add physiology inputs from the shared respiratory, hemodynamic, fluid, and electrolyte
  capabilities with a published/teaching label per input.
  Respiratory, hemodynamic and fluid are done. Electrolyte is not, and cannot be yet: there is
  no electrolyte capability to drive (last paragraph). The circulation view
  (`?view=circulation`, `src/modules/anesthesia/sandbox/circulation-sandbox.ts`) takes one lesson's
  authored patient baseline. At time zero it applies vasodilation, blood loss, a vasopressor or a
  mix, and runs the engine's `stepHemodynamics`, so the baroreflex answers. Its labels are read
  from the engine's own influence records rather than asserted: vasodilation and blood loss come
  back "not marked as a teaching term", the vasopressor as a teaching term. The baroreflex is
  left unblunted by anaesthetic depth, and the page says so rather than tying it silently to an
  input.
  Respiratory first: the sandbox's physiology view
  (`?view=physiology`, `src/modules/anesthesia/sandbox/physiology-sandbox.ts`) offers four inputs:
  the respiratory profile, the oxygen breathed for three minutes beforehand, then apnoea, normal
  breathing or half the tidal volume, and the duration. It runs the lessons' own gas exchange at
  the engine's tick. Each input carries its label. "Held to a published result" covers the three
  Benumof profiles, apnoea, and inspired oxygen (the alveolar gas equation). "Teaching
  calibration" covers term pregnancy and both breathing patterns, which run through the carbon
  dioxide store's taught coefficient. A run stops below 50% saturation and says why: carried on,
  the model drives oxygen to zero in a patient whose circulation it never lets fail. The other
  three capabilities each need their own inputs, labels and stopping rule, and are left for
  their own pass.
  Fluid: the fluid view (`?view=fluid`, `src/modules/anesthesia/sandbox/fluid-sandbox.ts`) takes
  one lesson's authored patient. At time zero it removes 0 to 30% of the blood, gives 0, 250, 500
  or 1000 mL of crystalloid, and gives 0, 1 or 2 units of packed red cells. Those are the
  circulation view's losses and the presets in `content/fluids.ts` and `content/blood-products.ts`.
  It then steps the engine's own `VirtualPatient`, awake, breathing room air, with no drug on board,
  and plots mean pressure and calculated oxygen delivery. The run happens in its own worker
  (`fluid.worker.ts`). Every lesson already loads the physiology module, so a page-side import of
  the virtual patient, even a lazy one, put about 5 KB gzipped of it into chunks the cockpit
  loads. The worker is left out of the first-visit precache with the sandbox page. A child's lesson offers no red cells,
  because the engine stocks them for adults only. Blood loss's label is read from the engine's
  attribution and comes back "not marked as a teaching term". The virtual patient does not flag
  crystalloid or red cells. The engine flags both `teachingModel: true` when a lesson gives them,
  so the view labels both "teaching calibration" and names the limitation record each rests on
  (`crystalloid-volume-model`, `prbc-fixed-unit-model`). `tests/unit/fluid-sandbox.test.ts` holds
  that label to the engine's own log. The stopping rule is volume, not time. The model's only
  volume term is a shortfall: above the patient's own volume the circulation answers nothing, so
  a flat line there would read as "more fluid is harmless". A run that would end above the
  patient's own volume draws time zero and says why. The other edge, circulatory arrest, cannot
  be reached from these inputs: the lowest mean pressure across all lessons at 30% loss is
  56 mmHg. So it has no rule. Plasma is left out because its outputs (PT ratio, fibrinogen)
  belong to coagulation, not volume. No explainer points at this view yet, so it shows no
  reverse link.
  Electrolyte: nothing to drive. The engine's state vector (`physiology/state.ts`) has no
  electrolyte field. The crystalloid limitation states that electrolyte effect is not modeled.
  Each of the twelve renal-electrolyte labs is its own state machine that reports authored
  values, and `hyperkalemia.ts` says its intervals are "not … potassium
  kinetics". The emergency-medicine and cardiology potassium labs say the same in their
  own words. A potassium or sodium input here would need a model nobody has written or
  validated. Inventing one for the sandbox would break the rule that each input says what it
  rests on. This item stays open until an electrolyte capability exists in the engine.
- [x] Make sandbox state addressable by URL (model, preset, inputs only); test that the URL
  carries no transcript, progress, or identifier.
  `sandboxQuery` writes exactly `model`, `patient`, `dose`, `minutes` and `vary`.
  `parseSandboxQuery` refuses an unknown key, a malformed number or a value no lesson authored
  rather than correcting it, so a link opens exactly what it says or says why it cannot.
- [x] Extend the forward-only architecture test to the sandbox module; assert no target or
  dose-solving control exists. `tests/arch/boundaries.test.ts` enumerates the sandbox's exports
  and reads every file under a `sandbox/` directory for target-solving names.
- [x] Replay the sandbox healthy-adult apnea state through the Benumof benchmark test.
  `tests/unit/physiology-sandbox.test.ts` runs the sandbox's apnoea state for the healthy,
  moderately ill and obese adult against Benumof, Dagg and Benumof 1997 at the declared 20%
  tolerance. It also asserts that the result equals `timeToDesaturationMinutes`, so this is the
  benchmarked model and not a second one that happens to agree.
- [x] Reverse-link: the sandbox suggests the scenario an explainer demonstrates.
  An explainer's "show me" may now carry a sandbox state as its URL query, and three do. Effect-site
  lag opens the pharmacology view, safe apnoea time the breathing view, and vasodilation versus
  hypovolaemia the circulation view. The cockpit's explainer drawer links there. Each sandbox view
  finds the explainer pointing at it and links the lesson that explainer demonstrates, drawn from
  the explainers rather than listed, so a new one appears on its own.

## 4. Offline, translation, and budget

- [x] Explainers and cards ship in the module's domain pack, not the shell; measure against the
  precache and interactive budgets in Brotli and record the headroom used.
  Each module's six explainers are bundled once, in that module's route chunk (anesthesia's ten in
  a chunk of their own), and never in the entry graph, even though the registry imports all of
  them for the review pages. `tests/unit/module-chunking.test.ts` holds that against the built
  `dist`. Measured 2026-12-12 by removing the explainer source from each built chunk and
  re-compressing: the 100 explainers cost 36.7 KB of Brotli in the first-visit precache, 1.8 to
  2.8 KB a module, which is also all one module adds to its own interactive cockpit graph.
  Anesthesia's three drug cards are their own 2.4 KB chunk, outside the entry graph. The precache
  now stands at 2,034.9 of 2,048 KB, so the knowledge layer is about a quarter of the 134 KB
  that was free on 2026-11-14; the rest is not attributed here. With 13 KB left, the next
  lesson is likely to need bytes found elsewhere first.
- [ ] Externalise all explainer and card strings into the translation catalogs.
  Not done, deliberately, and worth deciding before anyone does it. The catalog's own rule
  (`src/platform/i18n/catalog.ts`) is that clinical content never enters an interface catalog: it
  stays English, marked by the clinical-content notice, until a clinically reviewed translation
  exists. Explainer and card bodies are clinical, so externalising them today would relabel English
  text as `clinical` keys and translate nothing. The words around them (the "reflects" line, the
  sandbox link, the drawer controls) are already catalog keys. The useful version of this task
  arrives with the first clinically reviewed locale, and it should move the bodies into a
  per-locale clinical pack rather than the session group, which ships with every lesson's cockpit.
