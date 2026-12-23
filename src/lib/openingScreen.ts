/**
 * Which screen Stock opens on, given the clock and what's planned.
 *
 *   4:30 PM to 9 PM, dinner planned today  -> Cook tab (tonight's card leads)
 *   8 AM to 4:30 PM, something to buy      -> the shopping list
 *   anything else                          -> Recipes
 *
 * The clock alone is not enough: on a night with nothing planned it would open
 * an empty Cook tab. It lands on the Cook TAB, not in cook mode, because a
 * dinner can have several dishes and the plan sometimes changes.
 *
 * Pure module: no store, no router, no Date.now(). The caller passes `now`.
 */
import { cookWeek } from '@/lib/cookLaunch';
import type { RecipeIndex } from '@/lib/dinners';
import type { CookPlan, Meal } from '@/types';

export type OpeningScreen = 'cook' | 'shop' | 'recipes';

/** Minutes past local midnight. Start is inclusive, end is exclusive. */
export const SHOP_FROM = 8 * 60;
export const DINNER_FROM = 16 * 60 + 30;
export const DINNER_UNTIL = 21 * 60;

/** Away at least this long, and coming back counts as a fresh open. */
export const AWAY_MS = 2 * 60 * 60 * 1000;

export function openingScreen(input: {
  now: Date;
  dinnerPlanned: boolean;
  itemsToBuy: number;
}): OpeningScreen {
  const mins = input.now.getHours() * 60 + input.now.getMinutes();
  if (mins >= DINNER_FROM && mins < DINNER_UNTIL) return input.dinnerPlanned ? 'cook' : 'recipes';
  if (mins >= SHOP_FROM && mins < DINNER_FROM) return input.itemsToBuy > 0 ? 'shop' : 'recipes';
  return 'recipes';
}

/** Is there something still to cook tonight? Lunch and cooked meals don't count. */
export function dinnerPlanned(
  meals: Meal[],
  plans: CookPlan[],
  index: RecipeIndex,
  now: Date,
): boolean {
  return cookWeek(meals, plans, index, now, 1).some(
    (e) => e.kind === 'plan' || (e.meal.type !== 'lunch' && e.meal.status !== 'cooked'),
  );
}

export function wasAwayLongEnough(awaySince: number | null, now: number): boolean {
  return awaySince != null && now - awaySince >= AWAY_MS;
}

/**
 * Screens a return to the app may move you off: the top-level tabs only. An
 * open recipe, cook mode, a cook plan, the list wizard and every form stay put.
 */
const MOVABLE = new Set(['/', '/recipes', '/plan', '/cook', '/pipeline', '/pantry']);

export function canMoveFrom(pathname: string): boolean {
  return MOVABLE.has(pathname.replace(/(.)\/+$/, '$1'));
}
