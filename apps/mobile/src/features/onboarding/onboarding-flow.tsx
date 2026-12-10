
import {
  Text,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  useReducedMotion,
} from 'react-native-reanimated';


import {
  useI18n,
  type I18n,
} from '../../i18n/i18n';


import { useDesignInsets } from '../../ui/layout/design-insets';
import { usePhoneColumn } from '../../ui/layout/phone-column';
import { SystemBars } from '../../ui/layout/system-bars';
import { body as textBody } from '../../ui/type/fonts';





import {
  OnboardingCta,
  OnboardingHeader,
} from './onboarding-chrome';

import {
  pageExiting,
  stepEntering,
} from './onboarding-motion';

import { onboardingPalette } from './onboarding-palette';

import { StepWelcome } from './step-welcome';
import { StepName } from './step-name';
import { StepMoneyWays } from './step-money-ways';
import { StepEachPay } from './step-each-pay';
import { StepMoneyIn } from './step-money-in';
import { StepBills } from './step-bills';


import {
  WELCOME_STEP,
  NAME_STEP,
  MONEY_IN_STEP,
  BILLS_STEP,
  LAST_STEP,
  useOnboarding,
  type Onboarding,
} from './use-onboarding';

/**
 * The primary button for each step.
 */
function ctaFor(o: Onboarding, i18n: I18n) {
  const { t, language } = i18n;

  if (
    o.step === LAST_STEP &&
    o.nav.index >= o.deck.length
  ) {
    return {
      label:
        language === 'vi'
          ? 'Bắt đầu sử dụng SpendMate'
          : 'Start using SpendMate',
      icon: 'arrow_forward',
    } as const;
  }

  if (
    o.step === BILLS_STEP &&
    o.nav.index < o.deck.length
  ) {
    return {
      label: o.bills.length
        ? t('onboarding.bills.allDone')
        : t('onboarding.bills.skipAll'),
      icon: 'arrow_forward',
    } as const;
  }

  return {
    label: t('onboarding.continue'),
    icon: 'arrow_forward',
  } as const;
}

/**
 * SpendMate onboarding.
 *
 * 1. Welcome
 * 2. Name
 * 3. Income
 * 4. Fixed bills
 */
export function OnboardingFlow({
  startStep = WELCOME_STEP,
}: {
  readonly startStep?: number;
}) {
  const safeStartStep = Number.isFinite(startStep)
    ? Math.max(
        WELCOME_STEP,
        Math.min(LAST_STEP, Math.trunc(startStep)),
      )
    : WELCOME_STEP;

  const o = useOnboarding(safeStartStep);

  const i18n = useI18n();
  const reduceMotion = useReducedMotion();

  const { top, bottom } = useDesignInsets();
  const column = usePhoneColumn();

  const pal = onboardingPalette(o.step);
  const cta = ctaFor(o, i18n);

  const next = () => {
    if (!o.leaving) o.next();
  };

  const skip = () => {
    if (!o.leaving) o.skip();
  };

  const skipName = () => {
    if (!o.leaving) o.skipName();
  };

  const back = () => {
    if (!o.leaving) o.back();
  };

  const content = (() => {
    switch (o.step) {
      case WELCOME_STEP:
        return (
          <StepWelcome
            pal={pal}
            onStart={() => o.go(NAME_STEP)}
          />
        );

      case NAME_STEP:
        return (
          <StepName
            pal={pal}
            name={o.name}
            onName={o.setName}
            onContinue={next}
            onSkip={skipName}
          />
        );

      case MONEY_IN_STEP:
        switch (o.page) {
          case 'ways':
            return (
              <StepMoneyWays
                pal={pal}
                ways={o.reach.ways}
                onToggle={o.toggleWay}
                stepLabel={
                  i18n.language === 'vi' ? 'Bước 3 / 4' : 'Step 3 of 4'
                }
              />
            );

          case 'pay':
            return (
              <StepEachPay
                pal={pal}
                answers={o.reach}
                today={o.today}
                onAmount={o.setPayAmount}
                onEvery={o.setEvery}
                onWeekday={o.setWeekday}
                onFortnightAfter={o.setFortnightAfter}
                onTwiceDays={o.setTwiceDays}
              />
            );

          case 'salary':
            return (
              <StepMoneyIn
                pal={pal}
                income={o.income}
                payday={o.payday}
                dailyHint={o.dailyHint}
                guide={o.wheelGuide}
                onIncome={o.setIncome}
                onPayday={o.setPayday}
                onGuideDone={o.endWheelGuide}
              />
            );
        }

        return null;

      case BILLS_STEP:
        return (
          <StepBills
            pal={pal}
            deck={o.deck}
            bills={o.bills}
            answers={o.answers}
            nav={o.nav}
            onAnswers={o.setAnswers}
            onGo={o.billGo}
          />
        );


      default:
        return null;
    }
  })();

  const paged = o.step === MONEY_IN_STEP;

  const ownEntrance = o.step === WELCOME_STEP;

  const ownButton = o.step === WELCOME_STEP || o.step === NAME_STEP;

  const showSkip = false;

  return (
    <View style={{ flex: 1, backgroundColor: "#FAF5EC" }}>
      <SystemBars dark={pal.dark} />



      <View
        style={{
          flex: 1,
          width: column,
          alignSelf: 'center',
          paddingTop: top(60),
          paddingHorizontal: 20,
          paddingBottom: bottom(30),
        }}
      >
        <OnboardingHeader
          step={o.step}
          pal={pal}
          showSkip={showSkip && !o.leaving}
          onBack={back}
          onSkip={skip}
        />


        <Animated.View
          key={
            o.step === MONEY_IN_STEP
              ? `${o.step}:${o.page}`
              : o.step
          }
          {...(ownEntrance
            ? {}
            : {
                entering: stepEntering(
                  o.direction,
                  reduceMotion,
                ),
              })}
          {...(paged
            ? {
                exiting: pageExiting(
                  o.direction,
                  reduceMotion,
                ),
              }
            : {})}
          style={{
            flex: 1,
            minHeight: 0,
          }}
        >
          {content}
        </Animated.View>


        {ownButton ? null : (
          <OnboardingCta
            label={cta.label}
            icon={cta.icon}
            hot={o.step === LAST_STEP}
            pal={pal}
            dim={
              o.leaving ||
              (o.step === MONEY_IN_STEP &&
                o.page === 'ways' &&
                o.reach.ways.length === 0)
            }
            onPress={next}
          />
        )}
      </View>

      {o.leaving ? (
        <Animated.View
          entering={FadeIn.duration(180)}
          accessibilityViewIsModal
          accessibilityRole="progressbar"
          accessibilityLabel={
            i18n.language === 'vi'
              ? 'Đang chuẩn bị SpendMate'
              : 'Getting SpendMate ready'
          }
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            zIndex: 100,
            backgroundColor: 'rgba(20,15,30,.08)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text
            style={{
              ...textBody(16, 600),
              color: pal.btnFg,
              backgroundColor: pal.btnBg,
              paddingHorizontal: 20,
              paddingVertical: 12,
              borderRadius: 20,
              textAlign: 'center',
            }}
          >
            {i18n.language === 'vi'
              ? 'Đang chuẩn bị SpendMate…'
              : 'Getting SpendMate ready…'}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}
