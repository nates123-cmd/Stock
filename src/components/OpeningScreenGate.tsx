import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { openingRoute, whenStoresReady } from '@/lib/openingRoute';
import { canMoveFrom, wasAwayLongEnough } from '@/lib/openingScreen';

const AWAY_KEY = 'stock:away-since';
const isWeb = Platform.OS === 'web';

function readAway(): number | null {
  try {
    const n = Number(window.localStorage?.getItem(AWAY_KEY));
    return n > 0 ? n : null;
  } catch {
    return null;
  }
}

function writeAway(at: number): void {
  try {
    window.localStorage?.setItem(AWAY_KEY, String(at));
  } catch {
    /* native / private mode: the in-memory value still covers a resume */
  }
}

/** Launched from a home-screen icon rather than a browser tab. */
function isHomeScreenApp(): boolean {
  return isWeb && (window.navigator as { standalone?: boolean }).standalone === true;
}

/** An open sheet, or text sitting in a visible field. */
function isMidTask(): boolean {
  if (!isWeb) return false;
  if (document.querySelector('[aria-modal="true"]')) return true;
  return Array.from(document.querySelectorAll<HTMLInputElement>('input, textarea')).some(
    (el) =>
      el.value.trim() !== '' &&
      el.getClientRects().length > 0 &&
      // Tabs you have left stay laid out behind the current one, aria-hidden.
      !el.closest('[aria-hidden="true"]'),
  );
}

/**
 * Applies the opening-screen rule in the two cases app/index.tsx cannot see:
 *
 *  - iOS usually RESUMES a home-screen app where it was left, so `/` never
 *    renders. Coming back after two hours counts as a fresh open.
 *  - With no web manifest, a home-screen icon opens whatever URL it was saved
 *    from, which for Stock is often `/recipes`, not `/`.
 *
 * Never moves you off anything but a top-level tab, or while a sheet is open
 * or a field has text in it.
 */
export function OpeningScreenGate() {
  const router = useRouter();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let cancelWait = () => {};
    const apply = (stillOk: () => boolean) => {
      cancelWait();
      cancelWait = whenStoresReady(() => {
        if (stillOk() && !isMidTask()) router.navigate(openingRoute());
      });
    };

    if (
      pathRef.current === '/recipes' &&
      (isHomeScreenApp() || (isWeb && wasAwayLongEnough(readAway(), Date.now())))
    ) {
      apply(() => pathRef.current === '/recipes');
    }

    let awaySince: number | null = null;
    const onAway = () => {
      if (awaySince != null) return;
      awaySince = Date.now();
      if (isWeb) writeAway(awaySince);
    };
    const onBack = () => {
      const since = awaySince;
      awaySince = null;
      if (wasAwayLongEnough(since, Date.now())) apply(() => canMoveFrom(pathRef.current));
    };

    // On web use visibilitychange directly: AppState is not always emitted
    // when iOS resumes a home-screen app (see installWakeTriggers in lib/sync).
    if (isWeb) {
      const onVis = () => (document.visibilityState === 'hidden' ? onAway() : onBack());
      document.addEventListener('visibilitychange', onVis);
      return () => {
        cancelWait();
        document.removeEventListener('visibilitychange', onVis);
      };
    }
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') onAway();
      else if (s === 'active') onBack();
    });
    return () => {
      cancelWait();
      sub.remove();
    };
  }, [router]);

  return null;
}
