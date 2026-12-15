/**
 * The scenario JSON Schema and its validator
 * (engine/scenario-engine → Declarative Scenario Format).
 *
 * The schema is bundled so an editor can validate offline, and the validator is
 * written here rather than pulled in as a dependency, because the project holds a
 * dependency ceiling and this is a few hundred lines.
 *
 * Errors name the JSON pointer, the expected type, and the schema rule violated,
 * in plain language, so an educator authoring a file by hand can fix it without
 * reading the source.
 */

import { EVENT_TYPES } from './event-types';
import { InvalidPredicate, parsePredicate } from './predicate';
import { MATURITY_STATUSES } from '@platform/catalog/maturity';

export type JsonType = 'object' | 'array' | 'string' | 'number' | 'integer' | 'boolean';

export interface SchemaNode {
  readonly type: JsonType;
  readonly description: string;
  readonly properties?: Readonly<Record<string, SchemaNode>>;
  readonly required?: readonly string[];
  readonly items?: SchemaNode;
  readonly enum?: readonly (string | number)[];
  readonly minimum?: number;
  readonly maximum?: number;
  readonly minLength?: number;
  readonly minItems?: number;
  readonly pattern?: string;
  /** Allow properties beyond those declared. Defaults to false, so a typo is caught. */
  readonly additionalProperties?: boolean;
}

export interface ValidationError {
  /** JSON pointer to the offending node, for example `/patient/ageYears`. */
  readonly pointer: string;
  /** The schema rule that was violated. */
  readonly rule: string;
  /** Plain-language explanation an educator can act on. */
  readonly message: string;
}

/** A content note is shown in place of the title, so it stays one short sentence. */
export const CONTENT_NOTE_LIMIT = 160;

/**
 * The distinctive words of a title: everything but the short, common ones, so
 * "the", "of" and "a" do not read as a leak while "tamponade" does.
 */
function titleWords(text: string): string[] {
  return [...new Set(text.toLowerCase().match(/[a-z]{5,}/g) ?? [])];
}

const NUMBER_FIELD = (description: string, minimum?: number, maximum?: number): SchemaNode => ({
  type: 'number', description,
  ...(minimum !== undefined ? { minimum } : {}),
  ...(maximum !== undefined ? { maximum } : {}),
});

const STRING_FIELD = (description: string, minLength = 1): SchemaNode => ({
  type: 'string', description, minLength,
});

/** Every event type the timeline understands. An unknown type is rejected. */
export { EVENT_TYPES } from './event-types';

export const SCENARIO_SCHEMA: SchemaNode = {
  type: 'object',
  description: 'An Open Sim Lab clinical scenario.',
  required: ['schemaVersion', 'metadata', 'patient', 'equipment', 'formulary', 'timeline', 'debrief'],
  properties: {
    schemaVersion: { type: 'integer', description: 'The scenario schema version this file targets.', minimum: 1, maximum: 1 },
    metadata: {
      type: 'object',
      description: 'What this scenario is, who wrote it, and what it teaches.',
      required: ['id', 'version', 'maturity', 'title', 'author', 'license', 'estimatedMinutes', 'difficulty', 'objectives', 'clinicalReview'],
      properties: {
        id: { type: 'string', description: 'Stable identifier, lowercase with hyphens.', pattern: '^[a-z0-9-]+$' },
        version: { type: 'string', description: 'Semantic version of the scenario content.', pattern: '^\\d+\\.\\d+\\.\\d+$' },
        maturity: { type: 'string', description: 'Exact-version public maturity.', enum: MATURITY_STATUSES },
        title: STRING_FIELD('Learner-facing title.', 3),
        author: STRING_FIELD('Who wrote the scenario.', 2),
        license: STRING_FIELD('The open content license this scenario is released under.', 2),
        estimatedMinutes: NUMBER_FIELD('Expected duration in simulated minutes at 1x.', 1, 360),
        difficulty: { type: 'string', description: 'Learner-facing difficulty.', enum: ['introductory', 'intermediate', 'advanced'] },
        objectives: {
          type: 'array', description: 'Learning objectives, stated in learner-facing language.', minItems: 1,
          items: {
            type: 'object', description: 'One objective.',
            required: ['id', 'statement', 'measure'],
            properties: {
              id: { type: 'string', description: 'Stable objective identifier.', pattern: '^[a-z0-9-]+$' },
              statement: STRING_FIELD('What the learner should be able to do.', 10),
              measure: STRING_FIELD('How the debrief decides whether it was met.', 10),
            },
          },
        },
        clinicalReview: {
          type: 'object',
          description: 'The exact-version clinical review record. Unsigned preview content remains explicitly labeled.',
          required: ['reviewer', 'credential', 'reviewedOn', 'contentVersion', 'sources', 'reviewBy'],
          properties: {
            reviewer: STRING_FIELD('Full name of the reviewing clinician.', 2),
            credential: STRING_FIELD('For example MD, MBBS, CRNA.', 2),
            institution: STRING_FIELD('Where they practise.', 2),
            competingInterests: STRING_FIELD('Declared competing interests, or "None declared".', 2),
            reviewedOn: { type: 'string', description: 'ISO date of the review.', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
            reviewBy: { type: 'string', description: 'ISO date the review expires.', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
            contentVersion: STRING_FIELD('The scenario version that was reviewed.', 5),
            sources: { type: 'array', description: 'Sources consulted.', minItems: 1, items: STRING_FIELD('One source.', 5) },
          },
        },
        limitations: {
          type: 'array', description: 'Known limitations that bite near this scenario\'s teaching points.',
          items: STRING_FIELD('One limitation, named in the briefing.', 10),
        },
        contentNote: STRING_FIELD(
          'One sentence naming a distressing outcome a learner may want to decline, without naming the lesson.',
          10,
        ),
      },
    },
    patient: {
      type: 'object',
      description: 'The virtual patient. Nothing here describes a real person.',
      required: ['ageYears', 'sex', 'heightCm', 'weightKg', 'asaClass', 'diagnosis', 'procedure', 'baseline', 'airway', 'respiratory'],
      properties: {
        ageYears: NUMBER_FIELD('Age in years.', 0, 110),
        sex: { type: 'string', description: 'Biological sex, which the pharmacokinetic models take as a covariate.', enum: ['male', 'female'] },
        heightCm: NUMBER_FIELD('Height in centimetres.', 40, 220),
        weightKg: NUMBER_FIELD('Total body weight in kilograms.', 2, 300),
        asaClass: { type: 'integer', description: 'ASA physical status.', minimum: 1, maximum: 5 },
        diagnosis: STRING_FIELD('Primary diagnosis.', 3),
        procedure: STRING_FIELD('Planned procedure.', 3),
        comorbidities: { type: 'array', description: 'Comorbidities that alter the response, not just the text.', items: STRING_FIELD('One comorbidity.', 2) },
        medications: { type: 'array', description: 'Current medications.', items: STRING_FIELD('One medication.', 2) },
        allergies: { type: 'array', description: 'Documented allergies, which the engine enforces.', items: STRING_FIELD('One allergy.', 2) },
        fasting: STRING_FIELD('Fasting status.', 2),
        baseline: {
          type: 'object', description: 'The patient\'s own baseline, not a default.',
          required: ['heartRateBpm', 'meanArterialMmHg', 'strokeVolumeMl', 'hemoglobinGPerDl', 'bloodVolumeMl', 'coreTemperatureC'],
          properties: {
            heartRateBpm: NUMBER_FIELD('Baseline heart rate.', 25, 300),
            meanArterialMmHg: NUMBER_FIELD('Baseline mean arterial pressure.', 40, 180),
            strokeVolumeMl: NUMBER_FIELD('Baseline stroke volume.', 20, 150),
            hemoglobinGPerDl: NUMBER_FIELD('Baseline haemoglobin.', 4, 20),
            bloodVolumeMl: NUMBER_FIELD('Circulating blood volume.', 800, 8000),
            coreTemperatureC: NUMBER_FIELD('Core temperature.', 32, 45),
            arterialStiffness: NUMBER_FIELD('1.0 is a compliant artery; higher is stiffer.', 0.6, 2.5),
            baroreflexGain: NUMBER_FIELD('1.0 is a healthy reflex.', 0, 1.5),
            fixedStrokeVolume: { type: 'boolean', description: 'True where stroke volume cannot rise, as in severe aortic stenosis.' },
            coagulationFactorFraction: NUMBER_FIELD('Normalized starting clotting-factor concentration; 1 is normal.', 0.2, 1.5),
            fibrinogenGPerL: NUMBER_FIELD('Starting fibrinogen concentration.', 0.2, 8),
          },
        },
        airway: {
          type: 'object', description: 'Airway assessment, which drives the laryngoscopy model.',
          required: ['difficulty'],
          properties: {
            difficulty: NUMBER_FIELD('0 is unremarkable, 1 is the most difficult anatomy modelled.', 0, 1),
            difficultMaskVentilation: { type: 'boolean', description: 'Whether bag-mask ventilation is also difficult.' },
            assessment: STRING_FIELD('The bedside assessment shown to the learner.', 3),
          },
        },
        respiratory: {
          type: 'object', description: 'Respiratory reserve, which sets the safe apnoea time.',
          required: ['profile'],
          properties: {
            profile: { type: 'string', description: 'Which gas-exchange profile this patient matches.', enum: ['healthy', 'moderately-ill', 'obese', 'healthy-child', 'term-pregnancy'] },
          },
        },
      },
    },
    equipment: {
      type: 'object', description: 'Starting equipment and monitoring state.',
      required: ['monitoring', 'ventilator'],
      properties: {
        monitoring: {
          type: 'array', description: 'Monitors attached at the start.', minItems: 1,
          items: { type: 'string', description: 'One monitored parameter.', enum: ['ecg', 'nibp', 'arterial-line', 'capnography', 'pulse-oximetry', 'temperature', 'depth-index', 'train-of-four'] },
        },
        airwayDevice: {
          type: 'string', description: 'Airway device already in place at scenario start.',
          enum: ['facemask', 'tracheal-tube'],
        },
        startingTrainOfFourRatio: NUMBER_FIELD(
          'Optional starting quantitative ratio for a four-twitch residual-blockade vignette.',
          0.4,
          1,
        ),
        ventilator: {
          type: 'object', description: 'Initial ventilator settings.',
          required: ['mode', 'fio2'],
          properties: {
            mode: { type: 'string', description: 'Ventilation mode.', enum: ['volume-control', 'pressure-control', 'manual'] },
            fio2: NUMBER_FIELD('Inspired oxygen fraction. The hypoxic guard forbids below 0.21.', 0.21, 1),
            tidalVolumeMl: NUMBER_FIELD('Set tidal volume.', 0, 1200),
            respiratoryRateBpm: NUMBER_FIELD('Set respiratory rate.', 0, 40),
            freshGasFlowLPerMin: NUMBER_FIELD('Fresh gas flow.', 0.5, 15),
            sevofluranePercent: NUMBER_FIELD('Initial delivered sevoflurane concentration.', 0, 8),
            delivering: { type: 'boolean', description: 'Whether breaths are being delivered at the start.' },
          },
        },
      },
    },
    formulary: {
      type: 'array', description: 'The drugs available in this scenario. Device-only lessons may intentionally stock none.',
      items: {
        type: 'object', description: 'One available drug.',
        required: ['drugId', 'concentration', 'concentrationUnit', 'presets'],
        properties: {
          drugId: { type: 'string', description: 'International Nonproprietary Name, lowercase.', pattern: '^[a-z-]+$' },
          modelId: STRING_FIELD('Pharmacology model to use. Omitted means the default for the patient.', 3),
          deliveryModes: {
            type: 'array', description: 'Cockpit delivery modes offered for this drug.', minItems: 1,
            items: { type: 'string', description: 'One supported cockpit delivery mode.', enum: ['bolus', 'infusion'] },
          },
          concentration: NUMBER_FIELD('Syringe concentration.', 0.001, 1000),
          concentrationUnit: STRING_FIELD('Units of the concentration, stated in mass per volume.', 2),
          syringeVolumeMl: NUMBER_FIELD('Volume drawn up. An exhausted syringe cannot be pushed.', 1, 100),
          typicalDose: NUMBER_FIELD('Typical dose, used to decide what counts as implausible.', 0.0001, 10000),
          presets: {
            type: 'array', description: 'Preset doses, so a common dose is two interactions away.', minItems: 1,
            items: {
              type: 'object', description: 'One preset.',
              required: ['label', 'amount', 'unit'],
              properties: {
                label: STRING_FIELD('What the button says.', 1),
                amount: NUMBER_FIELD('Dose amount.', 0.0001, 10000),
                unit: STRING_FIELD('Dose unit, for example mg or mg/kg.', 1),
              },
            },
          },
        },
      },
    },
    timeline: {
      type: 'array', description: 'Scripted events, at a fixed tick or on a state predicate.',
      items: {
        type: 'object', description: 'One timeline event.',
        required: ['id', 'type'],
        properties: {
          id: { type: 'string', description: 'Stable event identifier.', pattern: '^[a-z0-9-]+$' },
          type: { type: 'string', description: 'What kind of event this is.', enum: [...EVENT_TYPES] },
          atTick: { type: 'integer', description: 'Simulated tick to fire at. Mutually exclusive with `when`.', minimum: 0 },
          when: STRING_FIELD('A state predicate, for example "spo2Percent < 90".', 3),
          repeatable: { type: 'boolean', description: 'Whether the event may fire more than once.' },
          value: NUMBER_FIELD('The magnitude, interpreted per event type.'),
          durationTicks: { type: 'integer', description: 'How long the event applies for.', minimum: 0 },
          target: STRING_FIELD(
            'What the event acts on: the rhythm id, the artifact id, or which equipment failed.', 3,
          ),
          message: STRING_FIELD('Learner-facing text for a narrative event or the log entry.', 3),
          severity: { type: 'string', description: 'Log severity.', enum: ['info', 'advisory', 'warning', 'critical', 'artifact'] },
        },
      },
    },
    replayPoints: {
      type: 'array', description: 'Authored points whose state may be reconstructed for targeted repetition.', minItems: 1,
      items: {
        type: 'object', description: 'One replay-safe decision point.',
        required: ['id', 'label', 'objectiveId', 'atTick', 'reason'],
        properties: {
          id: { type: 'string', description: 'Stable replay-point identifier.', pattern: '^[a-z0-9-]+$' },
          label: STRING_FIELD('Short learner-facing name for the decision.', 5),
          objectiveId: { type: 'string', description: 'The objective this repetition targets.', pattern: '^[a-z0-9-]+$' },
          atTick: { type: 'integer', description: 'The exact deterministic tick to reconstruct.', minimum: 1 },
          reason: STRING_FIELD('Why rehearsing this decision is useful.', 10),
        },
      },
    },
    rapidCycle: {
      type: 'array', description: 'Rapid-cycle decision points for timed protocol steps only.', minItems: 1,
      items: {
        type: 'object', description: 'One rapid-cycle decision point.',
        required: ['id', 'objectiveId', 'atTick', 'windowTicks', 'actionType', 'directive', 'sourceLocator', 'cycleCap'],
        properties: {
          id: { type: 'string', description: 'Stable identifier.', pattern: '^[a-z0-9-]+$' },
          objectiveId: { type: 'string', description: 'The timed protocol objective it serves.', pattern: '^[a-z0-9-]+$' },
          atTick: { type: 'integer', description: 'The decision point the rehearsal restores: a tick the timeline schedules, or 1 for an event at tick 0. With `when`, the offset after the first sample that satisfies it.', minimum: 1 },
          when: STRING_FIELD('A one-comparison state predicate anchoring the decision point to the learner\'s own run, for example "muscleRigidityFraction > 0.01".', 3),
          windowTicks: { type: 'integer', description: 'The window for the expected action.', minimum: 1 },
          actionType: { type: 'string', description: 'The learner action type that lands the step.', pattern: '^[a-z0-9-]+$' },
          actionPayload: { type: 'object', additionalProperties: true,
            description: 'Payload fields the landing action must carry, where the type alone is not the step. The semantic check holds each value to a string, number or boolean.' },
          actionAtLeast: { type: 'object', additionalProperties: true,
            description: 'Numeric payload fields the landing action must meet or exceed, for an objective that measures a threshold. A field may not also appear in actionPayload.' },
          cumulativeSettings: { type: 'boolean',
            description: 'Match the settings in effect, built up over the window\'s actions of this type in order, rather than any one action.' },
          settingsFromStart: { type: 'boolean',
            description: 'With cumulativeSettings, start the settings in effect from the lesson\'s starting equipment and every earlier action of this type, for an objective that reads the settings when its window closes.' },
          productAtLeast: {
            type: 'object', description: 'A minimum on the product of two or more numeric fields, such as minute ventilation as tidal volume times rate. Needs cumulativeSettings.',
            required: ['fields', 'minimum'],
            properties: {
              fields: { type: 'array', description: 'The numeric fields multiplied together, at least two.', minItems: 2,
                items: { type: 'string', description: 'One numeric payload field.', pattern: '^[A-Za-z0-9]+$' } },
              minimum: { type: 'number', description: 'The least the product may be.' },
            },
          },
          actionAtMost: { type: 'object', additionalProperties: true,
            description: 'Numeric payload fields the landing action may not exceed, the top of a range the objective measures.' },
          alsoRequires: {
            type: 'array', description: 'Further actions that must each land inside the same window, for an objective that measures two actions.', minItems: 1,
            items: {
              type: 'object', description: 'One further action and its matchers.',
              required: ['actionType'],
              properties: {
                actionType: STRING_FIELD('The learner action type that lands this step.', 2),
                actionPayload: { type: 'object', additionalProperties: true, description: 'Payload fields this action must carry.' },
                actionAtLeast: { type: 'object', additionalProperties: true, description: 'Numeric payload fields this action must meet or exceed.' },
                actionAtMost: { type: 'object', additionalProperties: true, description: 'Numeric payload fields this action may not exceed.' },
              },
            },
          },
          windowSumAtLeast: { type: 'object', additionalProperties: true,
            description: 'Numeric payload fields whose total over every matching action inside the window must meet or exceed the minimum, for an objective that measures a cumulative amount.' },
          directive: STRING_FIELD('The directive line shown when the window closes, at most 160 characters.', 10),
          sourceLocator: STRING_FIELD('Where the directive comes from in the scenario sources.', 10),
          cycleCap: { type: 'integer', description: 'Cycles before the rehearsal ends.', minimum: 3, maximum: 6 },
        },
      },
    },
    pausePoints: {
      type: 'array', description: 'Facilitator pause points, inert unless classroom mode is on.', minItems: 1,
      items: {
        type: 'object', description: 'One pause for the room.',
        required: ['id', 'question', 'region'],
        properties: {
          id: { type: 'string', description: 'Stable pause-point identifier.', pattern: '^[a-z0-9-]+$' },
          atTick: { type: 'integer', description: 'Simulated tick to pause at. Mutually exclusive with `when`.', minimum: 0 },
          when: STRING_FIELD('A one-comparison state predicate, for example "spo2Percent < 90".', 3),
          question: STRING_FIELD('The question for the room, at most 200 characters.', 10),
          region: { type: 'string', description: 'The screen region the question is about.', enum: ['monitor', 'analysis', 'actions'] },
        },
      },
    },
    stateTransitions: {
      type: 'object', description: 'A state-transition lesson\'s authored states, for the Why panel.',
      required: ['initial', 'transitions'],
      properties: {
        initial: {
          type: 'object', description: 'The state the lesson opens in.', required: ['state'],
          properties: {
            state: STRING_FIELD('The opening state, at most 80 characters.', 5),
            sourceLocator: STRING_FIELD('Where the opening state comes from in the scenario sources.', 10),
            teachingConvention: { type: 'boolean', description: 'The opening state is an Open Sim Lab teaching convention.' },
          },
        },
        transitions: {
          type: 'array', description: 'Every authored change of state after the opening.', minItems: 1,
          items: {
            type: 'object', description: 'One authored change of state.',
            required: ['eventId', 'to'],
            properties: {
              eventId: { type: 'string', description: 'The lesson event that marks the change.', pattern: '^[a-z0-9-]+$' },
              to: STRING_FIELD('The state entered, at most 80 characters.', 5),
              trigger: STRING_FIELD('The observation or accepted action that caused it, at most 160 characters.', 10),
              objectiveId: { type: 'string', description: 'The objective whose accepted step caused it; its statement is shown as the trigger.', pattern: '^[a-z0-9-]+$' },
              sourceLocator: STRING_FIELD('Where the transition comes from in the scenario sources.', 10),
              teachingConvention: { type: 'boolean', description: 'The transition is an Open Sim Lab teaching convention.' },
            },
          },
        },
      },
    },
    bookmarks: {
      type: 'array', description: 'Facilitator bookmarks: named moments on the lesson\'s reference transcripts.', minItems: 1,
      items: {
        type: 'object', description: 'One moment an instructor can jump to.',
        required: ['id', 'label', 'atTick', 'transcript'],
        properties: {
          id: { type: 'string', description: 'Stable bookmark identifier.', pattern: '^[a-z0-9-]+$' },
          label: STRING_FIELD('What the room will be looking at, at most 80 characters.', 5),
          atTick: { type: 'integer', description: 'The tick to hand over at; the transcript\'s actions before it are replayed.', minimum: 1 },
          transcript: { type: 'string', description: 'The reference transcript replayed to reach it.', enum: ['expert', 'common-error', 'recovery'] },
        },
      },
    },
    debrief: {
      type: 'object', description: 'The debrief rubric.',
      required: ['rubric'],
      properties: {
        rubric: {
          type: 'array', description: 'What the debrief looks for.', minItems: 1,
          items: {
            type: 'object', description: 'One rubric item.',
            required: ['id', 'objectiveId', 'question'],
            properties: {
              id: { type: 'string', description: 'Stable rubric identifier.', pattern: '^[a-z0-9-]+$' },
              objectiveId: { type: 'string', description: 'The objective this item evaluates.', pattern: '^[a-z0-9-]+$' },
              question: STRING_FIELD('The reflective question put to the learner.', 10),
              concept: STRING_FIELD('The concept explainer this item links to.', 3),
            },
          },
        },
      },
    },
  },
};

function typeOf(value: unknown): string {
  if (Array.isArray(value)) return 'array';
  if (value === null) return 'null';
  return typeof value;
}

/**
 * Validate `value` against `schema`. Loading fails before any simulation starts,
 * and every error names the pointer, the rule, and what to do about it.
 */
export function validateAgainstSchema(
  value: unknown,
  schema: SchemaNode = SCENARIO_SCHEMA,
  pointer = '',
): ValidationError[] {
  const errors: ValidationError[] = [];
  const actual = typeOf(value);

  const expected = schema.type === 'integer' ? 'number' : schema.type;
  if (actual !== expected) {
    errors.push({
      pointer: pointer || '/', rule: 'type',
      message: `Expected ${schema.type} at ${pointer || '/'} but found ${actual}. ${schema.description}`,
    });
    return errors;
  }
  if (schema.type === 'integer' && !Number.isInteger(value)) {
    errors.push({
      pointer, rule: 'type',
      message: `Expected a whole number at ${pointer} but found ${String(value)}.`,
    });
  }

  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errors.push({
        pointer, rule: 'minimum',
        message: `${pointer} is ${value}, below the minimum of ${schema.minimum}. ${schema.description}`,
      });
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      errors.push({
        pointer, rule: 'maximum',
        message: `${pointer} is ${value}, above the maximum of ${schema.maximum}. ${schema.description}`,
      });
    }
  }

  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errors.push({
        pointer, rule: 'minLength',
        message: `${pointer} must be at least ${schema.minLength} characters. ${schema.description}`,
      });
    }
    if (schema.pattern !== undefined && !new RegExp(schema.pattern).test(value)) {
      errors.push({
        pointer, rule: 'pattern',
        message: `${pointer} is "${value}", which does not match the required form ${schema.pattern}. ${schema.description}`,
      });
    }
  }

  if (schema.enum && !schema.enum.includes(value as string | number)) {
    errors.push({
      pointer, rule: 'enum',
      message: `${pointer} is "${String(value)}", which is not one of: ${schema.enum.join(', ')}.`,
    });
  }

  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errors.push({
        pointer, rule: 'minItems',
        message: `${pointer} needs at least ${schema.minItems} item(s) but has ${value.length}. ${schema.description}`,
      });
    }
    if (schema.items) {
      value.forEach((item, index) => {
        errors.push(...validateAgainstSchema(item, schema.items as SchemaNode, `${pointer}/${index}`));
      });
    }
  }

  if (schema.type === 'object' && typeof value === 'object' && value !== null) {
    const record = value as Record<string, unknown>;
    for (const key of schema.required ?? []) {
      if (!(key in record)) {
        const child = schema.properties?.[key];
        errors.push({
          pointer: `${pointer}/${key}`, rule: 'required',
          message: `${pointer || '/'} is missing the required field "${key}".`
            + (child ? ` It should be a ${child.type}: ${child.description}` : ''),
        });
      }
    }
    for (const [key, item] of Object.entries(record)) {
      const child = schema.properties?.[key];
      if (!child) {
        if (schema.additionalProperties === true) continue;
        errors.push({
          pointer: `${pointer}/${key}`, rule: 'additionalProperties',
          message: `${pointer || '/'} has an unknown field "${key}". `
            + `Known fields are: ${Object.keys(schema.properties ?? {}).join(', ')}.`,
        });
        continue;
      }
      errors.push(...validateAgainstSchema(item, child, `${pointer}/${key}`));
    }
  }

  return errors;
}

/** Extra rules the shape alone cannot express. */
export function validateScenarioSemantics(scenario: unknown): ValidationError[] {
  const errors: ValidationError[] = [];
  const record = scenario as Record<string, unknown>;
  const metadata = record.metadata as Record<string, unknown> | undefined;
  const patient = record.patient as Record<string, unknown> | undefined;
  const respiratory = patient?.respiratory as Record<string, unknown> | undefined;
  const timeline = record.timeline as Record<string, unknown>[] | undefined;
  const replayPoints = record.replayPoints as Record<string, unknown>[] | undefined;
  const debrief = record.debrief as { rubric?: Record<string, unknown>[] } | undefined;

  const objectiveIds = new Set(
    ((metadata?.objectives as { id: string }[] | undefined) ?? []).map((o) => o.id),
  );
  const supportedHealthyChild = (patient?.ageYears === 6 && patient?.weightKg === 20)
    || (metadata?.id === 'bronchiolitis' && patient?.ageYears === 1 && patient?.weightKg === 10)
    || (metadata?.id === 'croup' && patient?.ageYears === 3 && patient?.weightKg === 15)
    || (metadata?.id === 'pediatric-status-asthmaticus'
      && patient?.ageYears === 10 && patient?.weightKg === 32)
    || (metadata?.id === 'pediatric-septic-shock'
      && patient?.ageYears === 4 && patient?.weightKg === 16)
    || (metadata?.id === 'pediatric-dehydration-with-hypovolemia'
      && patient?.ageYears === 2 && patient?.weightKg === 12)
    || (metadata?.id === 'pediatric-diabetic-ketoacidosis'
      && patient?.ageYears === 9 && patient?.weightKg === 30)
    || (metadata?.id === 'pediatric-hypoglycemic-seizure'
      && patient?.ageYears === 5 && patient?.weightKg === 18)
    || (metadata?.id === 'pediatric-febrile-seizure'
      && patient?.ageYears === 2 && patient?.weightKg === 12)
    || (metadata?.id === 'pediatric-injury-safeguarding-escalation'
      && patient?.ageYears === 2 && patient?.weightKg === 12);
  if (respiratory?.profile === 'healthy-child' && !supportedHealthyChild) {
    errors.push({
      pointer: '/patient/respiratory/profile', rule: 'supported-profile',
      message: 'The healthy-child respiratory profile is currently bounded to the bundled '
        + '6-year-old, 20 kg teaching patient, the bronchiolitis scenario\'s exact 1-year-old, '
        + '10 kg fixture, the croup scenario\'s exact 3-year-old, 15 kg fixture, and the pediatric '
        + 'status-asthmaticus scenario\'s exact 10-year-old, 32 kg fixture, and the pediatric '
        + 'septic-shock scenario\'s exact 4-year-old, 16 kg fixture, and the pediatric '
        + 'dehydration scenario\'s exact 2-year-old, 12 kg fixture, and the pediatric DKA '
        + 'scenario\'s exact 9-year-old, 30 kg fixture, and the pediatric hypoglycemic-seizure '
        + 'scenario\'s exact 5-year-old, 18 kg fixture, and the pediatric febrile-seizure '
        + 'scenario\'s exact 2-year-old, 12 kg fixture, and the pediatric injury-safeguarding '
        + 'scenario\'s exact 2-year-old, 12 kg fixture. Use one '
        + 'declared fixture or author another explicitly sourced profile.',
    });
  }
  (debrief?.rubric ?? []).forEach((item, index) => {
    if (!objectiveIds.has(item.objectiveId as string)) {
      errors.push({
        pointer: `/debrief/rubric/${index}/objectiveId`, rule: 'reference',
        message: `Rubric item references objective "${String(item.objectiveId)}", which this scenario `
          + `does not declare. Declared objectives are: ${[...objectiveIds].join(', ')}.`,
      });
    }
  });
  (replayPoints ?? []).forEach((point, index) => {
    if (!objectiveIds.has(point.objectiveId as string)) {
      errors.push({
        pointer: `/replayPoints/${index}/objectiveId`, rule: 'reference',
        message: `Replay point references objective "${String(point.objectiveId)}", which this scenario `
          + `does not declare. Declared objectives are: ${[...objectiveIds].join(', ')}.`,
      });
    }
  });

  /**
   * A content note is shown before start, including on a blind draw where the
   * title is withheld. A note that repeats a distinctive word from its own
   * title gives the lesson away, which is the one thing it must not do, so the
   * overlap is refused rather than left to an author's eye.
   */
  const contentNote = metadata?.contentNote;
  if (typeof contentNote === 'string') {
    if (contentNote.length > CONTENT_NOTE_LIMIT) {
      errors.push({
        pointer: '/metadata/contentNote', rule: 'bounds',
        message: `A content note is at most ${CONTENT_NOTE_LIMIT} characters; this one is ${contentNote.length}.`,
      });
    }
    const leaked = titleWords(String(metadata?.title ?? ''))
      .filter((word) => titleWords(contentNote).includes(word));
    if (leaked.length > 0) {
      errors.push({
        pointer: '/metadata/contentNote', rule: 'leak',
        message: `A content note is shown while the title is withheld, so it may not repeat the title's `
          + `own words. Remove: ${leaked.join(', ')}.`,
      });
    }
  }

  const declaredObjectives = new Set(((metadata?.objectives ?? []) as readonly { id?: unknown }[])
    .map((objective) => String(objective.id)));
  const scheduledTicks = new Set((timeline ?? []).map((event) => Number(event.atTick)));
  (record.rapidCycle as readonly Record<string, unknown>[] | undefined ?? []).forEach((point, index) => {
    const pointer = `/rapidCycle/${index}`;
    const objectiveId = String(point.objectiveId);
    if (!declaredObjectives.has(objectiveId)) {
      errors.push({ pointer: `${pointer}/objectiveId`, rule: 'reference',
        message: `Rapid-cycle point "${String(point.id)}" serves "${objectiveId}", which the scenario does not declare.` });
    }
    if (isRecognitionObjective(objectiveId)) {
      errors.push({ pointer: `${pointer}/objectiveId`, rule: 'recognition',
        message: `Rapid-cycle point "${String(point.id)}" serves a recognition objective; telling a learner what to notice is cue leakage.` });
    }
    if (typeof point.directive === 'string' && point.directive.length > 160) {
      errors.push({ pointer: `${pointer}/directive`, rule: 'maxLength',
        message: `Rapid-cycle point "${String(point.id)}" has a directive longer than 160 characters.` });
    }
    // A payload matcher that matches nothing is a declaration the author did not finish.
    if (point.actionPayload !== undefined) {
      const payload = point.actionPayload as Record<string, unknown>;
      const entries = Object.entries(payload);
      if (entries.length === 0) {
        errors.push({ pointer: `${pointer}/actionPayload`, rule: 'minProperties',
          message: `Rapid-cycle point "${String(point.id)}" declares an empty action payload. Leave it out, or name the field that makes this action the step.` });
      }
      for (const [field, value] of entries) {
        if (!['string', 'number', 'boolean'].includes(typeof value)) {
          errors.push({ pointer: `${pointer}/actionPayload/${field}`, rule: 'type',
            message: `Rapid-cycle point "${String(point.id)}" matches payload field "${field}" against a ${typeof value}. An action payload carries strings, numbers and booleans.` });
        }
      }
    }
    if (point.actionAtLeast !== undefined) {
      const thresholds = Object.entries(point.actionAtLeast as Record<string, unknown>);
      if (thresholds.length === 0) {
        errors.push({ pointer: `${pointer}/actionAtLeast`, rule: 'minProperties',
          message: `Rapid-cycle point "${String(point.id)}" declares an empty threshold. Leave it out, or name the field and its minimum.` });
      }
      for (const [field, value] of thresholds) {
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          errors.push({ pointer: `${pointer}/actionAtLeast/${field}`, rule: 'type',
            message: `Rapid-cycle point "${String(point.id)}" holds "${field}" to a minimum that is not a finite number.` });
        }
        if (point.actionPayload !== undefined && field in (point.actionPayload as Record<string, unknown>)) {
          errors.push({ pointer: `${pointer}/actionAtLeast/${field}`, rule: 'conflict',
            message: `Rapid-cycle point "${String(point.id)}" matches "${field}" exactly and as a minimum. Declare one.` });
        }
      }
    }
    if (point.windowSumAtLeast !== undefined) {
      const totals = Object.entries(point.windowSumAtLeast as Record<string, unknown>);
      if (totals.length === 0) {
        errors.push({ pointer: `${pointer}/windowSumAtLeast`, rule: 'minProperties',
          message: `Rapid-cycle point "${String(point.id)}" declares an empty total. Leave it out, or name the field and its minimum.` });
      }
      for (const [field, value] of totals) {
        if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
          errors.push({ pointer: `${pointer}/windowSumAtLeast/${field}`, rule: 'type',
            message: `Rapid-cycle point "${String(point.id)}" holds the total of "${field}" to a minimum that is not a positive number.` });
        }
        if (point.actionPayload !== undefined && field in (point.actionPayload as Record<string, unknown>)) {
          errors.push({ pointer: `${pointer}/windowSumAtLeast/${field}`, rule: 'conflict',
            message: `Rapid-cycle point "${String(point.id)}" matches "${field}" exactly and as a total. Declare one.` });
        }
      }
    }
    // A range and the further steps' own bounds: numbers, and a floor no higher than its ceiling.
    const bounded: [string, Record<string, unknown>][] = [[pointer, point as Record<string, unknown>],
      ...((Array.isArray(point.alsoRequires) ? point.alsoRequires : []) as Record<string, unknown>[])
        .map((step, index): [string, Record<string, unknown>] => [`${pointer}/alsoRequires/${index}`, step])];
    for (const [at, step] of bounded) {
      const floors = (step.actionAtLeast ?? {}) as Record<string, unknown>;
      const ceilings = step.actionAtMost as Record<string, unknown> | undefined;
      for (const [kind, fields] of [['actionAtLeast', step === point ? {} : floors], ['actionAtMost', ceilings ?? {}]] as const) {
        for (const [field, value] of Object.entries(fields)) {
          if (typeof value !== 'number' || !Number.isFinite(value)) {
            errors.push({ pointer: `${at}/${kind}/${field}`, rule: 'type',
              message: `Rapid-cycle point "${String(point.id)}" bounds "${field}" by something that is not a finite number.` });
          }
        }
      }
      if (ceilings !== undefined && Object.keys(ceilings).length === 0) {
        errors.push({ pointer: `${at}/actionAtMost`, rule: 'minProperties',
          message: `Rapid-cycle point "${String(point.id)}" declares an empty ceiling. Leave it out, or name the field and its maximum.` });
      }
      for (const [field, ceiling] of Object.entries(ceilings ?? {})) {
        const floor = floors[field];
        if (typeof floor === 'number' && typeof ceiling === 'number' && floor > ceiling) {
          errors.push({ pointer: `${at}/actionAtMost/${field}`, rule: 'range',
            message: `Rapid-cycle point "${String(point.id)}" holds "${field}" to at least ${floor} and at most ${ceiling}, which no action meets.` });
        }
      }
    }
    if (point.cumulativeSettings !== undefined && point.cumulativeSettings !== true) {
      errors.push({ pointer: `${pointer}/cumulativeSettings`, rule: 'type',
        message: `Rapid-cycle point "${String(point.id)}" sets cumulativeSettings to something other than true. Leave it out to match one action.` });
    }
    if (point.cumulativeSettings !== undefined && point.windowSumAtLeast !== undefined) {
      errors.push({ pointer: `${pointer}/cumulativeSettings`, rule: 'conflict',
        message: `Rapid-cycle point "${String(point.id)}" reads settings in effect and totals across actions. A setting is replaced, not added: declare one.` });
    }
    if (point.settingsFromStart !== undefined && point.settingsFromStart !== true) {
      errors.push({ pointer: `${pointer}/settingsFromStart`, rule: 'type',
        message: `Rapid-cycle point "${String(point.id)}" sets settingsFromStart to something other than true. Leave it out to read only the window's settings.` });
    }
    if (point.settingsFromStart !== undefined && point.cumulativeSettings === undefined) {
      errors.push({ pointer: `${pointer}/settingsFromStart`, rule: 'requires',
        message: `Rapid-cycle point "${String(point.id)}" starts settings from the run's beginning but does not read settings in effect. Declare cumulativeSettings too.` });
    }
    // A product is a derived quantity: two fields at least, each named once, a positive floor,
    // and settings in effect, because a learner sets the factors in separate actions.
    if (point.productAtLeast !== undefined) {
      const product = point.productAtLeast as { fields?: unknown; minimum?: unknown };
      const fields = Array.isArray(product.fields) ? product.fields as unknown[] : [];
      if (new Set(fields).size !== fields.length) {
        errors.push({ pointer: `${pointer}/productAtLeast/fields`, rule: 'unique',
          message: `Rapid-cycle point "${String(point.id)}" names a field twice in a product. A square is not what any objective here measures; name each factor once.` });
      }
      if (typeof product.minimum === 'number' && (!Number.isFinite(product.minimum) || product.minimum <= 0)) {
        errors.push({ pointer: `${pointer}/productAtLeast/minimum`, rule: 'type',
          message: `Rapid-cycle point "${String(point.id)}" holds a product to a minimum that is not a positive number.` });
      }
      for (const field of fields) {
        if (point.actionPayload !== undefined && typeof field === 'string'
          && field in (point.actionPayload as Record<string, unknown>)) {
          errors.push({ pointer: `${pointer}/productAtLeast/fields`, rule: 'conflict',
            message: `Rapid-cycle point "${String(point.id)}" matches "${field}" exactly and as a factor of a product. Declare one.` });
        }
      }
      if (point.cumulativeSettings === undefined) {
        errors.push({ pointer: `${pointer}/productAtLeast`, rule: 'requires',
          message: `Rapid-cycle point "${String(point.id)}" holds a product without reading settings in effect. A learner sets each factor in its own action, so no one action carries both: declare cumulativeSettings.` });
      }
    }
    // A cycle restores one fixed tick, so it only fits a lesson whose crisis is scheduled.
    // An event at tick 0 is not restorable — the engine has to step once before the state
    // exists — so a point for it opens at tick 1, and that is the one offset allowed.
    if (point.when !== undefined) {
      // Anchored to the learner's run: the predicate has to parse, and no timeline tick applies.
      try { parsePredicate(String(point.when)); } catch (error) {
        errors.push({ pointer: `${pointer}/when`, rule: 'predicate',
          message: `Rapid-cycle point "${String(point.id)}": ${error instanceof InvalidPredicate ? error.message : String(error)}` });
      }
    } else if (!scheduledTicks.has(Number(point.atTick))
      && !(Number(point.atTick) === 1 && scheduledTicks.has(0))) {
      errors.push({ pointer: `${pointer}/atTick`, rule: 'scheduled',
        message: `Rapid-cycle point "${String(point.id)}" opens at tick ${String(point.atTick)}, which is no `
          + 'scheduled timeline event. A cycle restores a fixed tick, so a crisis the learner\'s own actions '
          + `time cannot carry one. Scheduled ticks are: ${[...scheduledTicks].sort((a, b) => a - b).join(', ')}.` });
    }
  });

  const pausePoints = record.pausePoints as readonly Record<string, unknown>[] | undefined;
  const pauseIds = new Set<string>();
  (pausePoints ?? []).forEach((point, index) => {
    const pointer = `/pausePoints/${index}`;
    if (pauseIds.has(String(point.id))) {
      errors.push({ pointer, rule: 'unique', message: `Pause point "${String(point.id)}" is declared twice.` });
    }
    pauseIds.add(String(point.id));
    if ((point.atTick !== undefined) === (point.when !== undefined)) {
      errors.push({ pointer, rule: 'oneOf',
        message: `Pause point "${String(point.id)}" must declare exactly one of "atTick" or "when".` });
    }
    if (typeof point.when === 'string') {
      try { parsePredicate(point.when); } catch (error) {
        if (!(error instanceof InvalidPredicate)) throw error;
        errors.push({ pointer: `${pointer}/when`, rule: 'predicate', message: error.message });
      }
    }
    if (typeof point.question === 'string' && point.question.length > 200) {
      errors.push({ pointer: `${pointer}/question`, rule: 'maxLength',
        message: `Pause point "${String(point.id)}" asks a question longer than 200 characters.` });
    }
  });

  errors.push(...stateTransitionErrors(record.stateTransitions,
    new Set(((record.metadata as { objectives?: readonly { id: string }[] } | undefined)?.objectives ?? []).map((objective) => objective.id))));

  const bookmarks = record.bookmarks as readonly Record<string, unknown>[] | undefined;
  const bookmarkIds = new Set<string>();
  (bookmarks ?? []).forEach((bookmark, index) => {
    const pointer = `/bookmarks/${index}`;
    if (bookmarkIds.has(String(bookmark.id))) {
      errors.push({ pointer, rule: 'unique', message: `Bookmark "${String(bookmark.id)}" is declared twice.` });
    }
    bookmarkIds.add(String(bookmark.id));
    if (typeof bookmark.label === 'string' && bookmark.label.length > 80) {
      errors.push({ pointer: `${pointer}/label`, rule: 'maxLength',
        message: `Bookmark "${String(bookmark.id)}" has a label longer than 80 characters.` });
    }
  });

  (timeline ?? []).forEach((event, index) => {
    const hasTick = event.atTick !== undefined;
    const hasPredicate = event.when !== undefined;
    if (hasTick === hasPredicate) {
      errors.push({
        pointer: `/timeline/${index}`, rule: 'oneOf',
        message: `Timeline event "${String(event.id)}" must declare exactly one of "atTick" or "when". `
          + (hasTick ? 'It declares both.' : 'It declares neither.'),
      });
    }
    if (event.type === 'laryngospasm'
      && (typeof event.value !== 'number' || !Number.isFinite(event.value)
        || event.value < 0 || event.value > 1)) {
      errors.push({
        pointer: `/timeline/${index}/value`, rule: 'range',
        message: `Timeline event "${String(event.id)}" must declare laryngospasm severity from 0 to 1.`,
      });
    }
    if (event.type === 'upper-airway-obstruction'
      && (typeof event.value !== 'number' || !Number.isFinite(event.value)
        || event.value < 0 || event.value > 1)) {
      errors.push({
        pointer: `/timeline/${index}/value`, rule: 'range',
        message: `Timeline event "${String(event.id)}" must declare upper-airway obstruction severity from 0 to 1.`,
      });
    }
    if (event.type === 'opioid-ventilatory-impairment'
      && (typeof event.value !== 'number' || !Number.isFinite(event.value)
        || event.value < 0 || event.value > 1)) {
      errors.push({
        pointer: `/timeline/${index}/value`, rule: 'range',
        message: `Timeline event "${String(event.id)}" must declare opioid ventilatory impairment severity from 0 to 1.`,
      });
    }
    if (event.type === 'perioperative-hypothermia'
      && (typeof event.value !== 'number' || !Number.isFinite(event.value)
        || event.value < 34 || event.value >= 36)) {
      errors.push({
        pointer: `/timeline/${index}/value`, rule: 'range',
        message: `Timeline event "${String(event.id)}" must declare a finite hypothermic target from 34°C up to but not including 36°C.`,
      });
    }
    if (event.type === 'perioperative-hyperglycemia'
      && (typeof event.value !== 'number' || !Number.isFinite(event.value)
        || event.value <= 180 || event.value > 400)) {
      errors.push({
        pointer: `/timeline/${index}/value`, rule: 'range',
        message: `Timeline event "${String(event.id)}" must declare a finite hyperglycemic point-of-care result above 180 and at most 400 mg/dL.`,
      });
    }
    if (event.type === 'anaphylaxis'
      && (typeof event.value !== 'number' || !Number.isFinite(event.value)
        || event.value < 0 || event.value > 1)) {
      errors.push({
        pointer: `/timeline/${index}/value`, rule: 'range',
        message: `Timeline event "${String(event.id)}" must declare anaphylaxis severity from 0 to 1.`,
      });
    }
    if (event.type === 'anaphylaxis'
      && !['cefazolin', 'community-food-exposure'].includes(String(event.target ?? ''))) {
      errors.push({
        pointer: `/timeline/${index}/target`, rule: 'enum',
        message: `Timeline event "${String(event.id)}" must identify a supported modeled exposure.`,
      });
    }
    if (event.type === 'local-anesthetic-toxicity'
      && (typeof event.value !== 'number' || !Number.isFinite(event.value)
        || event.value < 0 || event.value > 1)) {
      errors.push({
        pointer: `/timeline/${index}/value`, rule: 'range',
        message: `Timeline event "${String(event.id)}" must declare local-anesthetic toxicity severity from 0 to 1.`,
      });
    }
    if (event.type === 'local-anesthetic-toxicity' && event.target !== 'bupivacaine') {
      errors.push({
        pointer: `/timeline/${index}/target`, rule: 'enum',
        message: `Timeline event "${String(event.id)}" must identify the modeled exposure "bupivacaine".`,
      });
    }
  });

  // The review record must cover the version actually shipping.
  const version = metadata?.version;
  const review = metadata?.clinicalReview as Record<string, unknown> | undefined;
  if (review && review.contentVersion !== version) {
    errors.push({
      pointer: '/metadata/clinicalReview/contentVersion', rule: 'currency',
      message: `The clinical review covers version ${String(review.contentVersion)} but the scenario is `
        + `version ${String(version)}. A content change invalidates its review record; it needs re-review.`,
    });
  }

  return errors;
}

/**
 * A recognition objective, by the naming convention every lesson follows: its
 * id leads with "recognize" or "recognise", or names a recognition.
 */
/**
 * A transition table is only worth having if every row says on whose authority it happens:
 * a source locator, or a plain statement that it is Open Sim Lab's teaching convention. A row
 * with neither, or with both, is refused.
 */
function stateTransitionErrors(table: unknown, objectiveIds: ReadonlySet<string>): ValidationError[] {
  if (!table || typeof table !== 'object') return [];
  const record = table as Record<string, unknown>;
  const errors: ValidationError[] = [];
  const pointer = '/stateTransitions';
  const authority = (row: Record<string, unknown>, at: string, name: string) => {
    if (row.teachingConvention !== undefined && row.teachingConvention !== true) {
      errors.push({ pointer: `${at}/teachingConvention`, rule: 'enum',
        message: `${name} may only set teachingConvention to true; leave it out otherwise.` });
    }
    const sourced = typeof row.sourceLocator === 'string' && row.sourceLocator.trim().length > 0;
    if (sourced === (row.teachingConvention === true)) {
      errors.push({ pointer: at, rule: 'oneOf', message: sourced
        ? `${name} declares both a source locator and the teaching-convention flag; it is one or the other.`
        : `${name} has neither a source locator nor the teaching-convention flag, so the Why panel could not say on whose authority it holds.` });
    }
  };
  const initial = record.initial && typeof record.initial === 'object' ? record.initial as Record<string, unknown> : null;
  if (initial) {
    if (typeof initial.state === 'string' && initial.state.length > 80) {
      errors.push({ pointer: `${pointer}/initial/state`, rule: 'maxLength', message: 'The opening state is named in more than 80 characters.' });
    }
    authority(initial, `${pointer}/initial`, 'The opening state');
  }
  const eventIds = new Set<string>();
  const rows = Array.isArray(record.transitions) ? record.transitions as Record<string, unknown>[] : [];
  rows.forEach((row, index) => {
    const at = `${pointer}/transitions/${index}`;
    const id = String(row.eventId);
    if (eventIds.has(id)) errors.push({ pointer: at, rule: 'unique', message: `Transition "${id}" is declared twice.` });
    eventIds.add(id);
    if (typeof row.to === 'string' && row.to.length > 80) {
      errors.push({ pointer: `${at}/to`, rule: 'maxLength', message: `Transition "${id}" enters a state named in more than 80 characters.` });
    }
    if (typeof row.trigger === 'string' && row.trigger.length > 160) {
      errors.push({ pointer: `${at}/trigger`, rule: 'maxLength', message: `Transition "${id}" has a trigger longer than 160 characters.` });
    }
    // What moved it is either written out or is the accepted step for one of the lesson's own
    // objectives, whose statement the panel then shows: one or the other, never both or neither.
    if ((row.trigger === undefined) === (row.objectiveId === undefined)) {
      errors.push({ pointer: at, rule: 'oneOf', message: row.trigger === undefined
        ? `Transition "${id}" says neither what moved it nor which objective's step did.`
        : `Transition "${id}" declares both a trigger and an objective; it is one or the other.` });
    }
    if (typeof row.objectiveId === 'string' && !objectiveIds.has(row.objectiveId)) {
      errors.push({ pointer: `${at}/objectiveId`, rule: 'reference',
        message: `Transition "${id}" names objective "${row.objectiveId}", which the scenario does not declare.` });
    }
    authority(row, at, `Transition "${id}"`);
  });
  return errors;
}

export function isRecognitionObjective(objectiveId: string): boolean {
  return /^recogni[sz]e-/.test(objectiveId) || /(?:^|-)recognition(?:-|$)/.test(objectiveId);
}

export function validateScenario(scenario: unknown): ValidationError[] {
  const structural = validateAgainstSchema(scenario);
  // Semantic checks assume the shape is right, so only run them if it is.
  return structural.length > 0 ? structural : validateScenarioSemantics(scenario);
}
