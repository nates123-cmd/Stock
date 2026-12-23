/**
 * Reads the live stores and answers "where should Stock open right now?".
 * The rule itself is in lib/openingScreen; this is only the wiring.
 */
import type { Href } from 'expo-router';
import { activeExtras } from '@/lib/activeList';
import { isAlwaysHave } from '@/lib/alwaysHave';
import { indexRecipes } from '@/lib/dinners';
import { dinnerPlanned, openingScreen } from '@/lib/openingScreen';
import { MANUAL_ACTIVE, MANUAL_STAPLE } from '@/lib/shopping';
import { useCookPlanStore } from '@/store/cookPlans';
import { useExtrasStore } from '@/store/extras';
import { useHaveStore } from '@/store/have';
import { usePlanStore } from '@/store/plan';
import { usePushedStore } from '@/store/pushed';
import { useRecipeStore } from '@/store/recipes';

const STORES = [
  usePlanStore,
  useRecipeStore,
  useCookPlanStore,
  useExtrasStore,
  usePushedStore,
  useHaveStore,
];

/** Longest a cold open waits on local storage before going with what it has. */
const MAX_WAIT_MS = 1500;

/** Rows on the shopping list's Active view (same rules as shopping.tsx). */
function itemsToBuy(): number {
  const { checked, alwaysHave } = useHaveStore.getState();
  return activeExtras(useExtrasStore.getState().items, {
    pushed: usePushedStore.getState().items,
    pendingKeys: new Set(),
    checked,
    manualHome: (ex) => {
      if (ex.originId === MANUAL_STAPLE) return 'staples';
      if (ex.originId === MANUAL_ACTIVE) return 'active';
      if (ex.originId == null) {
        return isAlwaysHave(ex.canonicalName, alwaysHave) ? 'staples' : 'active';
      }
      return null;
    },
    inHave: (name) =>
      isAlwaysHave(name, alwaysHave) || checked[name.toLowerCase().trim()] === true,
  }).length;
}

export function openingRoute(now = new Date()): Href {
  const screen = openingScreen({
    now,
    dinnerPlanned: dinnerPlanned(
      usePlanStore.getState().meals,
      useCookPlanStore.getState().plans,
      indexRecipes(useRecipeStore.getState().recipes),
      now,
    ),
    itemsToBuy: itemsToBuy(),
  });
  if (screen === 'cook') return '/cook';
  if (screen === 'shop') return { pathname: '/plan', params: { segment: 'shop' } };
  return '/recipes';
}

/**
 * Calls back once the stores have loaded from this device (not the cloud, so
 * it works offline), or after MAX_WAIT_MS. Returns a cancel function.
 */
export function whenStoresReady(done: () => void): () => void {
  let finished = false;
  const offs: (() => void)[] = [];
  const finish = (notify: boolean) => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    offs.forEach((off) => off());
    if (notify) done();
  };
  const check = () => {
    if (STORES.every((s) => s.getState().hydrated)) finish(true);
  };
  const timer = setTimeout(() => finish(true), MAX_WAIT_MS);
  for (const s of STORES) offs.push(s.subscribe(check));
  check();
  return () => finish(false);
}
