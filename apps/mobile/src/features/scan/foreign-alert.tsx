import { useI18n } from '../../i18n/i18n';
import { phoneNumberStyle } from '../../money/device-money';
import { useHomeCurrency } from '../../money/use-money-format';
import { foreignAmountLabel } from './pay-options';
import { ScanAlert } from './scan-card';
import type { ScanPhase } from './use-scan';

/**
 * A QR from another country's scheme: named, not payable from SpendMate, and loggable by hand.
 * Travel mode and FX conversion are gone, so a foreign amount is never priced automatically;
 * the user logs it by hand in đồng.
 */
export function ForeignAlert({
  phase,
  onLog,
  onRetry,
}: {
  readonly phase: Extract<ScanPhase, { kind: 'foreign' }>;
  readonly onLog: () => void;
  readonly onRetry: () => void;
}) {
  const { t, language } = useI18n();
  const home = useHomeCurrency();
  const { failure } = phase;
  const scheme = t(`scan.scheme.${failure.scheme ?? 'other'}`);
  const title =
    failure.scheme === undefined ? t('scan.abroad.titleOther') : t('scan.abroad.title', { scheme });

  const amount = foreignAmountLabel(failure, { home, language, phone: phoneNumberStyle() });

  return (
    <ScanAlert
      icon="public"
      title={title}
      body={t('scan.abroad.body', { symbol: home.symbol })}
      secondary={{ label: t('scan.tryAgain'), onPress: onRetry }}
      primary={{
        label: amount ? t('scan.abroad.log', { amount }) : t('scan.abroad.logPlain'),
        onPress: onLog,
      }}
    />
  );
}
