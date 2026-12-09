import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FullWindowOverlay } from 'react-native-screens';

const SHOW_MS = 2000;
const Overlay = Platform.OS === 'ios' ? FullWindowOverlay : ReactOverlay;

function ReactOverlay({ children }: { readonly children: ReactNode }) {
  return <>{children}</>;
}

const ToastContext = createContext<
  ((text: string, holdMs?: number, tone?: 'success') => void) | null
>(null);

export function ToastHost({
  children,
}: {
  readonly children: ReactNode;
}) {
  const [notice, setNotice] = useState<{ text: string; tone: 'success' | undefined } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const insets = useSafeAreaInsets();

  const show = useCallback((text: string, holdMs = SHOW_MS, tone?: 'success') => {
    clearTimeout(timer.current);
    setNotice({ text, tone });
    AccessibilityInfo.announceForAccessibility(text);
    timer.current = setTimeout(() => setNotice(null), holdMs);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext value={show}>
      {children}
      {notice !== null ? (
        <Overlay>
          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              bottom: insets.bottom + 150,
              left: 20,
              right: 20,
              alignItems: 'center',
            }}
          >
            <Pressable
              accessibilityRole="alert"
              onPress={() => setNotice(null)}
              style={{
                backgroundColor: '#202124',
                borderRadius: 24,
                paddingHorizontal: 18,
                paddingVertical: 12,
                maxWidth: 340,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                shadowColor: '#000',
                shadowOpacity: 0.12,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
              }}
            >
              {notice.tone === 'success' ? (
                <Text accessible={false} style={{ color: '#4ADE80', fontSize: 16 }}>✓</Text>
              ) : null}
              <Text style={{
                flexShrink: 1,
                color: '#FFFFFF',
                fontSize: 14,
                fontWeight: '600',
                textAlign: 'center',
              }}>{notice.text}</Text>
            </Pressable>
          </View>
        </Overlay>
      ) : null}
    </ToastContext>
  );
}

export function useToast() {
  const show = use(ToastContext);
  if (!show) throw new Error('useToast needs a ToastHost above it');
  return show;
}
