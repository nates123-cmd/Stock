import { describe, expect, it } from 'vitest';
import type { CookPlan, Meal, Recipe } from '@/types';
import { indexRecipes } from '@/lib/dinners';
import {
  AWAY_MS,
  canMoveFrom,
  dinnerPlanned,
  openingScreen,
  wasAwayLongEnough,
} from '@/lib/openingScreen';

const at = (h: number, m = 0) => new Date(2026, 11, 22, h, m);
const open = (now: Date, planned: boolean, items: number) =>
  openingScreen({ now, dinnerPlanned: planned, itemsToBuy: items });

describe('openingScreen', () => {
  it('opens Cook from 4:30 PM until 9 PM when dinner is planned', () => {
    expect(open(at(16, 29), true, 0)).toBe('recipes');
    expect(open(at(16, 30), true, 5)).toBe('cook');
    expect(open(at(20, 59), true, 5)).toBe('cook');
    expect(open(at(21), true, 5)).toBe('recipes');
  });
  it('opens Recipes at dinner time when nothing is planned', () => {
    expect(open(at(18), false, 5)).toBe('recipes');
  });
  it('opens the list from 8 AM until 4:30 PM when it has items', () => {
    expect(open(at(7, 59), true, 5)).toBe('recipes');
    expect(open(at(8), true, 5)).toBe('shop');
    expect(open(at(16, 29), true, 5)).toBe('shop');
    expect(open(at(12), true, 0)).toBe('recipes');
  });
});

describe('dinnerPlanned', () => {
  const index = indexRecipes([
    { id: 'r1', title: 'Ragu', status: 'active', ingredients: [], steps: [], yield: { serves: 2 } },
  ] as unknown as Recipe[]);
  const meal = (extra: Partial<Meal> = {}): Meal => ({
    id: 'm1',
    date: new Date(2026, 11, 22),
    dishes: [{ id: 'd1', recipeId: 'r1', title: 'Ragu' }],
    ...extra,
  });
  const has = (m: Meal[], p: CookPlan[] = []) => dinnerPlanned(m, p, index, at(18));

  it('counts an unlabeled or dinner meal today', () => {
    expect(has([meal()])).toBe(true);
    expect(has([meal({ type: 'dinner' })])).toBe(true);
  });
  it('ignores lunch, cooked, skipped, tomorrow and dishes with no recipe', () => {
    expect(has([meal({ type: 'lunch' })])).toBe(false);
    expect(has([meal({ status: 'cooked' })])).toBe(false);
    expect(has([meal({ status: 'skipped' })])).toBe(false);
    expect(has([meal({ date: new Date(2026, 11, 23) })])).toBe(false);
    expect(has([meal({ dishes: [{ id: 'd', title: 'takeout' }] })])).toBe(false);
  });
  it('counts a cook plan served today', () => {
    const plan = { id: 'p', status: 'active', serveAt: at(19) } as unknown as CookPlan;
    expect(has([], [plan])).toBe(true);
  });
});

describe('coming back to the app', () => {
  it('needs two hours away', () => {
    expect(wasAwayLongEnough(null, 1e12)).toBe(false);
    expect(wasAwayLongEnough(1e12, 1e12 + AWAY_MS - 1)).toBe(false);
    expect(wasAwayLongEnough(1e12, 1e12 + AWAY_MS)).toBe(true);
  });
  it('only moves off top-level tabs', () => {
    for (const p of ['/', '/recipes', '/recipes/', '/plan', '/cook']) expect(canMoveFrom(p)).toBe(true);
    for (const p of ['/recipes/r1', '/cook/r1', '/cook/meal/m1', '/cook-plan/p1', '/build-list', '/capture']) {
      expect(canMoveFrom(p)).toBe(false);
    }
  });
});
