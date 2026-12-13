/**
 * The pre-start briefing of a blind draw (deliberate-practice-loop → blind draw).
 *
 * It renders `blindBriefing` and nothing else: the content note, the duration and the maturity
 * label, which are what a learner needs to decline a case without learning what it is. The
 * title, the patient's problem, the objectives and the scenario id are not props, so they cannot
 * reach this page; `tests/ui/blind-draw-route.test.tsx` checks the rendered page, its accessible
 * names, the document title and the URL for every lesson in every module.
 */
import { Button, SiteBar, Toggle } from '@platform/ui';
import { t } from '@platform/i18n/messages';
import { MATURITY_LABELS } from '@platform/governance/publication';
import type { BlindBriefing } from '../catalog/blind-draw';
import '@platform/i18n/messages-session';

export interface BlindDrawBriefingProps {
  readonly moduleHeading: string;
  readonly basePath: string;
  readonly poolSize: number;
  /** Every lab in the module, so the page can say how many the rule leaves out. */
  readonly moduleSize: number;
  /** Null when "unseen only" leaves nothing to draw. */
  readonly briefing: BlindBriefing | null;
  readonly unseenOnly: boolean;
  readonly onUnseenOnly: (unseenOnly: boolean) => void;
  readonly onStart: () => void;
  readonly onDrawAgain: () => void;
}

export function BlindDrawBriefing({
  moduleHeading, basePath, poolSize, moduleSize, briefing, unseenOnly, onUnseenOnly, onStart, onDrawAgain,
}: BlindDrawBriefingProps) {
  return (
    <>
      <SiteBar current={basePath} />
      <main className="reading" id="main">
        <p className="catalog-path__eyebrow">{t('route.eyebrow')}</p>
        <h1>{t('draw.heading')}</h1>
        <p>{t('draw.intro')}</p>
        {poolSize > 0 && <p className="reading__aside">{t('draw.pool', { count: poolSize, total: moduleSize, module: moduleHeading })}</p>}
        {poolSize === 0 ? (
          <p role="status">{t('draw.none')}</p>
        ) : briefing === null ? (
          <p role="status">{t('draw.exhausted')}</p>
        ) : (
          <section aria-label={t('draw.heading')} style={{ display: 'grid', gap: 'var(--space-2)', marginBlock: 'var(--space-4)' }}>
            <p>{briefing.contentNote ? t('draw.note', { note: briefing.contentNote }) : t('draw.no-note')}</p>
            <p>{t('draw.minutes', { minutes: briefing.estimatedMinutes })}</p>
            <p><span className="badge">{MATURITY_LABELS[briefing.maturity]}</span></p>
          </section>
        )}
        {poolSize > 0 && (
          <>
            <Toggle checked={unseenOnly} onChange={onUnseenOnly} label={t('draw.unseen')} />
            <p style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
              {briefing && <Button variant="primary" onClick={onStart}>{t('draw.start')}</Button>}
              <Button onClick={onDrawAgain}>{t('draw.again')}</Button>
            </p>
            <p className="field__hint">{t('draw.again-hint')}</p>
          </>
        )}
        <p><a href={basePath}>{t('draw.back')}</a></p>
      </main>
    </>
  );
}
