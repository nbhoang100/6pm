import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState } from 'react-native';

import { surfaces } from '../../../modules/surfaces';
import { deviceCaptureLog } from '../../data/device-capture-log';
import { useCategoryLimits } from '../../data/category-limits';
import { readSpendsBetween, useStoreQuery } from '../../data/diary-queries';
import { useMoney, useMoneyStore } from '../../data/money-provider';
import type { MoneyStore } from '../../data/money-store';
import { useWidgetStyle } from '../../data/widget-style';
import { useI18n } from '../../i18n/i18n';
import { phoneNumberStyle } from '../../money/device-money';
import { useMoneyFormat } from '../../money/use-money-format';
import { useLookSettings } from '../looks/look-settings-provider';
import { useEntitlement } from '../purchases/purchases-provider';
import { useTravel } from '../travel/travel-provider';
import { useNewYear } from '../pots/use-new-year';
import { pinnedClock, useClock } from '../../ui/theme/clock';
import { useFirstCatchNotice } from '../reminders/first-catch-notice';
import { useClosedHistory } from './use-closed-history';
import { useHideAmounts } from './use-hide-amounts';
import { contextStrings, hostOf, surfaceContext } from './surface-context';
import { nativeReach } from './native-reach';
import { widgetLook } from './surface-palette';
import { snapshotKey, surfaceSnapshot } from './surface-snapshot';
import { useLiveActivity } from './use-live-activity';

/** Writes wait this long after the last change, so a burst of edits is written once. */
const DEBOUNCE_MS = 1000;

const host = hostOf(Constants.expoConfig?.extra?.['apiBase']);

const report = (error: unknown) => Sentry.captureException(error);

/**
 * Keeps what the widgets, the share extension and the Live Activity show in step with the money:
 * the snapshot and the context are written a second after they change and again whenever 6pm
 * goes to the background; the companion pictures are drawn again when the Max form or serious
 * mode changes; the waiting payment's Live Activity follows its spend.
 */
export function useSurfaceWriters() {
  const money = useMoney();
  const store = useMoneyStore();
  const { t, language } = useI18n();
  const format = useMoneyFormat();
  const home = format.currency.code;
  const { look } = useLookSettings();
  const { max } = useEntitlement();
  const { trip, rates } = useTravel();
  const tripCurrency = trip?.currency.code ?? null;
  const serious = true;
  const worn = look;
  const ownConfig = undefined;
  const firstCatch = useFirstCatchNotice();

  const widget = useMemo(
    () => widgetLook({ max, look: worn, serious, ...(ownConfig ? { config: ownConfig } : {}) }),
    [max, worn, ownConfig, serious],
  );
  const { tradition } = useNewYear();
  const [hideAmounts] = useHideAmounts();
  const history = useClosedHistory();
  const { now } = useClock();
  // The SpendMate widget's month numbers come from the calendar month's own spends —
  // the cycle's list can straddle two months — and its limit from the category limits
  // added up. Until the query answers, the cycle's spends stand in.
  const widgetStyle = useWidgetStyle();
  const limits = useCategoryLimits();
  const monthLimit = useMemo(() => {
    const values = Object.values(limits).filter((v) => typeof v === 'number' && v > 0);
    return values.length === 0 ? null : values.reduce((sum, v) => sum + v, 0);
  }, [limits]);
  const monthKey = money.today.slice(0, 7);
  const monthDays = new Date(
    Number(monthKey.slice(0, 4)),
    Number(monthKey.slice(5, 7)),
    0,
  ).getDate();
  const monthFrom = `${monthKey}-01`;
  const monthTo = `${monthKey}-${String(monthDays).padStart(2, '0')}`;
  const monthRangeKey = `${monthFrom}:${monthTo}`;
  const monthQuery = useCallback(
    async (s: MoneyStore) => ({
      rangeKey: monthRangeKey,
      spends: await readSpendsBetween(s, monthFrom, monthTo),
    }),
    [monthFrom, monthRangeKey, monthTo],
  );
  const monthResult = useStoreQuery(monthQuery, undefined, true);
  const monthSpends =
    monthResult?.rangeKey === monthRangeKey ? monthResult.spends : money.cycleSpends;
  // The pinned minute moves the widgets along with the app, in development only.
  const pinnedNow = __DEV__ && pinnedClock() !== null ? now : null;
  const snapshot = useMemo(
    () =>
      surfaceSnapshot({
        money,
        look: widget,
        maxLook: max ? worn : null,
        t,
        format,
        language,
        writtenAt: new Date(),
        ...(history ? { closedHistory: history.closed, since: history.since } : {}),
        tradition,
        hideAmounts,
        pinnedAt: pinnedNow,
        scan: nativeReach.scan,
        monthSpends,
        widgetStyle,
        monthLimit,
      }),
    [
      money,
      widget,
      max,
      worn,
      t,
      format,
      language,
      history,
      tradition,
      hideAmounts,
      pinnedNow,
      monthSpends,
      widgetStyle,
      monthLimit,
    ],
  );
  const key = snapshotKey(snapshot);

  // The latest values, read by a write that fires later.
  const latest = useRef({ snapshot, money, language, t, tripCurrency, rates, home, firstCatch });
  latest.current = { snapshot, money, language, t, tripCurrency, rates, home, firstCatch };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const writing = useRef<Promise<unknown>>(Promise.resolve());

  /** Writes the latest snapshot and context now, after any write still running. */
  const writeNow = useCallback(() => {
    const native = surfaces;
    if (!native) return;
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    writing.current = writing.current
      .then(async () => {
        const now = latest.current;
        const written = { ...now.snapshot, writtenAt: new Date().toISOString() };
        await native.writeSurface('snapshot', JSON.stringify(written));
        if (host === null) return;
        const rules = await store.tables.rules.all();
        const context = surfaceContext({
          money: now.money,
          rules,
          language: now.language,
          host,
          strings: contextStrings(now.t, now.firstCatch),
          tripCurrency: now.tripCurrency,
          rates: now.rates?.rates.rates ?? [],
          currency: now.home,
          numberStyle: phoneNumberStyle(),
          keepWords: await deviceCaptureLog.isOn(),
        });
        await native.writeSurface('context', JSON.stringify(context));
      })
      .catch(report);
  }, [store]);

  useEffect(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(writeNow, DEBOUNCE_MS);
  }, [key, language, t, tripCurrency, rates, home, firstCatch, writeNow]);

  // The capture log turned on or off: the extensions keep an alert's words, or stop, at once.
  const logOn = useRef<boolean | null>(null);
  useEffect(
    () =>
      deviceCaptureLog.subscribe(() => {
        void deviceCaptureLog.isOn().then((on) => {
          if (on === logOn.current) return;
          logOn.current = on;
          writeNow();
        });
      }),
    [writeNow],
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') writeNow();
    });
    return () => {
      sub.remove();
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, [writeNow]);

  useLiveActivity(widget, format);
}
