import * as Sentry from '@sentry/react-native';
import { usePathname } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { AppState } from 'react-native';

import { type MoneyFormat } from '@6pm/domain';
import { spendmatePalette } from '@6pm/theme';

import { surfaces } from '../../../modules/surfaces';
import { useMoney } from '../../data/money-provider';
import { useI18n } from '../../i18n/i18n';
import { useClock } from '../../ui/theme/clock';
import { pendingPayState } from './activity-state';
import { liveActivityPlan, pendingPayments, type ActivityPlan } from './live-activity-plan';
import type { WidgetLook } from './surface-palette';

/** Scan's own route: while it is open it is still asking "Did it go through?". */
const SCAN_ROUTE = '/scan';

/**
 * Runs the Live Activity plan whenever the money, the route or the foreground changes: the
 * newest waiting QR payment of the money day gets one activity, which ends once it is answered.
 * Activities of kinds the app no longer starts (close, saved, travel) are ended on sight. One
 * run at a time, each reading what iOS has running at that moment.
 */
export function useLiveActivity(look: WidgetLook, format: MoneyFormat) {
  const money = useMoney();
  const { t } = useI18n();
  const hour = Math.floor(useClock().hour);
  const pathname = usePathname();

  const palette = useMemo(
    () =>
      spendmatePalette(look.look),
    [look, hour],
  );
  const held = pathname === SCAN_ROUTE;
  const inputs = useRef({ money, t, format, palette, look, held });
  inputs.current = { money, t, format, palette, look, held };
  const running = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    const native = surfaces;
    if (!native) return;
    const run = () => {
      running.current = running.current
        .then(async () => {
          const now = inputs.current;
          const running = await native.listActivities();
          for (const activity of running) {
            if (
              activity.kind === 'close' ||
              activity.kind === 'saved' ||
              activity.kind === 'travel'
            ) {
              await native.endActivity(activity.id, null);
            }
          }

          const foreground = AppState.currentState === 'active';
          const enabled = native.activitiesEnabled();
          const pay = liveActivityPlan({
            running,
            pending: pendingPayments(now.money),
            closed: now.money.closedDays.some((d) => d.day === now.money.today),
            foreground,
            enabled,
            held: now.held,
            stateOf: (spend) =>
              JSON.stringify(
                pendingPayState(spend, {
                  t: now.t,
                  format: now.format,
                  palette: now.palette,
                  serious: now.look.serious,
                }),
              ),
          });
          await apply(native, pay);
        })
        .catch((error: unknown) => Sentry.captureException(error));
    };
    run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => sub.remove();
  }, [money, t, format, palette, look, pathname]);
}

/** Runs a plan; the id of the activity it started, or null when it started none. */
async function apply(
  native: NonNullable<typeof surfaces>,
  plan: ActivityPlan,
): Promise<string | null> {
  for (const { id, finalStateJson } of plan.end) await native.endActivity(id, finalStateJson);
  for (const { id, stateJson } of plan.update) await native.updateActivity(id, stateJson);
  if (!plan.start) return null;
  return native.startActivity(plan.start.kind, plan.start.key, plan.start.stateJson);
}
