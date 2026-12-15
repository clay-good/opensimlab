/**
 * The Why panel (learning/knowledge-layer → The Why Panel).
 *
 * Generated from the engine's own attribution data for the CURRENT state, using
 * this session's actual numbers. It is not prewritten text, and where a
 * contributor comes from a teaching model rather than a published one it says so
 * in that line.
 */

import { Badge, Button, Drawer } from '@platform/ui';
import { FIELDS, type StateField } from '@anesthesia/physiology';
import { EXPLAINERS } from '@anesthesia/content/explainers';
import { t } from '@platform/i18n/messages';
import { formatElapsed } from '@platform/clock/simulation-clock';
import type { TransitionRecord } from './transition-record';
import type { BranchRecord, WhySource } from './why-source';
import '@platform/i18n/messages-session';

/** Which explainer each attribution term links to. */
/**
 * Which explainer answers "why is this happening" for each attribution term.
 *
 * EVERY term the engine can emit needs an entry. The panel names the term
 * whatever happens, but the reading behind it is the point of opening the panel
 * at all — and the terms added most recently were the ones most worth reading
 * about: a learner watching a pressure collapse from unrelieved hypoxaemia is
 * exactly the person who should be pushed toward the safe-apnoea explainer.
 * `tests/ui/why-panel.test.tsx` fails the build if a term has no entry.
 */
const TERM_EXPLAINERS: Record<string, string> = {
  'propofol-vasodilation': 'vasodilation-versus-hypovolemia',
  'opioid-vasodilation': 'vasodilation-versus-hypovolemia',
  hypovolemia: 'vasodilation-versus-hypovolemia',
  'propofol-myocardial-depression': 'vasodilation-versus-hypovolemia',
  'positive-pressure-ventilation': 'vasodilation-versus-hypovolemia',
  apnea: 'preoxygenation-and-safe-apnea-time',
  'marginal-mask-ventilation': 'preoxygenation-and-safe-apnea-time',
  'upper-airway-closure': 'capnogram-morphology',
  'anaphylaxis-vasodilation': 'vasodilation-versus-hypovolemia',
  'anaphylaxis-capillary-leak': 'vasodilation-versus-hypovolemia',
  'epinephrine-alpha': 'vasodilation-versus-hypovolemia',
  'epinephrine-beta': 'vasodilation-versus-hypovolemia',
  'local-anesthetic-bradycardia': 'vasodilation-versus-hypovolemia',
  'local-anesthetic-myocardial-depression': 'vasodilation-versus-hypovolemia',
  'opioid-bradycardia': 'hypnotic-opioid-synergy',
  'surgical-stimulus': 'hypnotic-opioid-synergy',
  // The baroreflex is why a pressure that fell is not still falling, which is
  // the same lesson as telling vasodilation from hypovolaemia.
  baroreflex: 'vasodilation-versus-hypovolemia',
  vasopressor: 'vasodilation-versus-hypovolemia',
  'volatile-vasodilation': 'vasodilation-versus-hypovolemia',
  'volatile-myocardial-depression': 'vasodilation-versus-hypovolemia',
  // The hypoxic terms all lead to safe apnoea time, because the question they
  // raise is always the same one: how long was there, and what was spent.
  'hypoxic-tachycardia': 'preoxygenation-and-safe-apnea-time',
  'hypoxic-bradycardia': 'preoxygenation-and-safe-apnea-time',
  'hypoxic-myocardial-failure': 'preoxygenation-and-safe-apnea-time',
  'rocuronium-blockade': 'train-of-four-and-residual-blockade',
  'hypermetabolic-tachycardia': 'malignant-hyperthermia-early-pattern',
  'hypermetabolic-heat': 'malignant-hyperthermia-early-pattern',
  'hypermetabolic-rigidity': 'malignant-hyperthermia-early-pattern',
  'dantrolene-relief': 'malignant-hyperthermia-early-pattern',
  'active-cooling': 'malignant-hyperthermia-early-pattern',
};

/** Exported so a test can require every emitted term to have an entry. */
export const TERM_EXPLAINER_IDS = TERM_EXPLAINERS;

/**
 * Terms whose label names a cause the lesson leaves the learner to recognize: anaphylaxis,
 * malignant hyperthermia's hypermetabolism, local-anesthetic toxicity. In a lesson drawn blind
 * the panel still ranks them, but says the cause is not yet named and offers no explainer whose
 * title would name it (knowledge-layer → hidden state does not leak through the explanation).
 * A treatment's term (epinephrine, dantrolene, cooling) is not here: it follows the learner's
 * own action, which already named the cause.
 */
export const HIDDEN_CAUSE_TERMS: ReadonlySet<string> = new Set([
  'anaphylaxis-vasodilation', 'anaphylaxis-capillary-leak',
  'hypermetabolic-tachycardia', 'hypermetabolic-heat', 'hypermetabolic-rigidity',
  'local-anesthetic-bradycardia', 'local-anesthetic-myocardial-depression',
]);

export interface WhyPanelProps {
  readonly open: boolean;
  readonly field: StateField | null;
  readonly value: number | null;
  /** What to explain from, picked by the lesson's fidelity class (`whySource`). */
  readonly source: WhySource;
  /** A lesson drawn blind: name only what the learner has observed until the debrief. */
  readonly withheld?: boolean;
  readonly onClose: () => void;
  readonly onOpenExplainer: (id: string) => void;
  readonly onOpenDrugCard: (drugId: string) => void;
}

export function WhyPanel({
  open, field, value, source, withheld = false, onClose, onOpenExplainer, onOpenDrugCard,
}: WhyPanelProps) {
  if (!field) return null;
  const spec = FIELDS[field];
  const authoredExplanation = source.fidelityClass === 'state_transition' ? source.authoredExplanation : undefined;
  const contributors = source.fidelityClass === 'branching_encounter' ? [] : source.contributors;
  const entry = contributors.find((candidate) => candidate.variable === field);

  return (
    <Drawer open={open} title={t('why.title', { field: spec.label })} onClose={onClose}>
      <p className="numeric" style={{ font: 'var(--type-vital-m)' }}>
        {value === null ? '--' : value.toFixed(spec.precision)}{' '}
        <span className="vital-tile__unit">{spec.unit}</span>
      </p>

      {source.fidelityClass === 'state_transition' && <TransitionSection record={source.transition} withheld={withheld} />}

      {source.fidelityClass === 'branching_encounter' ? <BranchSection record={source.branch} withheld={withheld} />
        : authoredExplanation ? <p className="field__hint">{withheld ? t('why.authored-withheld') : authoredExplanation}</p> : !entry || entry.terms.length === 0 ? (
        <p className="field__hint">{t('why.nothing', { field: spec.label.toLowerCase() })}</p>
      ) : (
        <>
          <p className="field__hint">{t('why.ranked')}</p>
          <ul style={{ listStyle: 'none' }}>
            {entry.terms.map((term) => {
              const hidden = withheld && HIDDEN_CAUSE_TERMS.has(term.termId);
              const explainerId = hidden ? undefined : TERM_EXPLAINERS[term.termId];
              const explainer = EXPLAINERS.find((candidate) => candidate.id === explainerId);
              return (
                <li key={term.termId} className="why-panel__term">
                  <div>
                    <div>{hidden ? t('why.cause-withheld') : term.label}</div>
                    <div
                      className="why-panel__bar"
                      style={{ inlineSize: `${Math.round(term.share * 100)}%` }}
                      aria-hidden="true"
                    />
                    {term.teachingModel && (
                      <Badge kind="teaching">
                        {t('why.teaching')}
                      </Badge>
                    )}
                    {explainer && (
                      <Button variant="ghost" compact onClick={() => onOpenExplainer(explainer.id)}>
                        {explainer.title}
                      </Button>
                    )}
                    {term.termId.startsWith('propofol') && (
                      <Button variant="ghost" compact onClick={() => onOpenDrugCard('propofol')}>
                        {t('why.card-propofol')}
                      </Button>
                    )}
                    {term.termId.startsWith('opioid') && (
                      <Button variant="ghost" compact onClick={() => onOpenDrugCard('remifentanil')}>
                        {t('why.card-remifentanil')}
                      </Button>
                    )}
                    {term.termId.startsWith('rocuronium') && (
                      <Button variant="ghost" compact onClick={() => onOpenDrugCard('rocuronium')}>
                        {t('why.card-rocuronium')}
                      </Button>
                    )}
                  </div>
                  <span className="why-panel__share">
                    {(term.share * 100).toFixed(0)}%
                    <span className="visually-hidden"> {t('why.of-change')}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p className="reading__aside">{t('why.aside')}</p>
    </Drawer>
  );
}

/**
 * A state-transition lesson changes state because an authored rule says so, not because a
 * model moved a number. This says which rule, when, and on whose authority.
 */
function TransitionSection({ record, withheld }: { readonly record: TransitionRecord; readonly withheld: boolean }) {
  // Drawn blind, the state names and their triggers say what the lesson is about, and a source
  // locator can name the condition it cites. What stays is what the learner already saw.
  if (withheld) {
    return (
      <section className="why-panel__transition" aria-label={t('why.state-withheld')}>
        <p>{t('why.state-withheld')}</p>
        {record.previous !== undefined && record.observed && (
          <p className="reading__aside">{t('why.state-withheld-observed', { time: formatElapsed(record.atTick ?? 0), message: record.observed })}</p>
        )}
        <p className="reading__aside">{record.teachingConvention ? t('why.state-convention') : t('why.state-source-withheld')}</p>
      </section>
    );
  }
  return (
    <section className="why-panel__transition" aria-label={t('why.state-now', { state: record.state })}>
      <p>{t('why.state-now', { state: record.state })}</p>
      {record.previous === undefined ? (
        <p className="field__hint">{t('why.state-opening')}</p>
      ) : (
        <>
          <p className="field__hint">{t('why.state-previous', { previous: record.previous })}</p>
          <p className="field__hint">{t('why.state-trigger', { time: formatElapsed(record.atTick ?? 0), trigger: record.trigger ?? '' })}</p>
          {record.observed && <p className="reading__aside">{t('why.state-observed', { message: record.observed })}</p>}
        </>
      )}
      {record.teachingConvention ? (
        <p className="reading__aside">{t('why.state-convention')}</p>
      ) : record.sourceLocator ? (
        <p className="reading__aside">{t('why.state-source', { source: record.sourceLocator })}</p>
      ) : null}
    </section>
  );
}

/**
 * A branching encounter follows an authored branch because of a recorded decision, or because an
 * expected step was not recorded by a declared threshold. Either way the panel states the record,
 * never a judgement of the learner. No lesson in the catalogue is a branching encounter yet.
 */
function BranchSection({ record, withheld }: { readonly record: BranchRecord; readonly withheld: boolean }) {
  // Drawn blind, the branch, the expected step and the consequence all say what the lesson is about.
  const authority = record.teachingConvention ? t('why.state-convention')
    : withheld ? t('why.state-source-withheld')
      : record.sourceLocator ? t('why.state-source', { source: record.sourceLocator }) : null;
  const time = formatElapsed(record.atTick);
  return (
    <section className="why-panel__transition" aria-label={withheld ? t('why.branch-withheld') : t('why.branch-now', { branch: record.branch })}>
      {withheld ? <p>{t('why.branch-withheld')}</p> : (
        <>
          <p>{t('why.branch-now', { branch: record.branch })}</p>
          <p className="field__hint">{record.selectedBy.kind === 'decision'
            ? t('why.branch-decision', { time, decision: record.selectedBy.decision })
            : t('why.branch-omission', { time, expected: record.selectedBy.expected })}</p>
          <p className="field__hint">{t('why.branch-consequence', { consequence: record.consequence })}</p>
        </>
      )}
      {authority && <p className="reading__aside">{authority}</p>}
    </section>
  );
}
