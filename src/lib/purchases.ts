import type { PantryItem } from '@/types';
import { computeExpiry, cycleEstimateDays, matchKey } from '@/lib/pantry';

/**
 * Is a bought NAME the same thing as this pantry item's name? Exact, or one name
 * extends the other by whole words ("salt" / "salt flakes") or a plural.
 *
 * A bare startsWith is not enough: it filed a purchase of "butter" under
 * "buttermilk". That matters more now that a cart push records purchases with
 * nobody looking at the result.
 */
export function samePantryName(a: string, b: string): boolean {
  const x = matchKey(a);
  const y = matchKey(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const [short, long] = x.length < y.length ? [x, y] : [y, x];
  return long.startsWith(short) && /^(e?s)?( |$)/.test(long.slice(short.length));
}

/** The pantry row a purchase belongs to: an exact name first, then a close one. */
export function pantryIndexFor(name: string, items: { canonicalName: string }[]): number {
  const k = matchKey(name);
  const exact = items.findIndex((p) => matchKey(p.canonicalName) === k);
  return exact >= 0 ? exact : items.findIndex((p) => samePantryName(p.canonicalName, name));
}

/**
 * Take back the purchase recorded at exactly `at` (a cart push you then
 * restored: you did not get it after all).
 *
 * Returns the item to keep, `null` when the purchase is what created the row, or
 * `undefined` when the latest purchase is not this one and nothing should change.
 */
export function withoutPurchase(item: PantryItem, at: Date): PantryItem | null | undefined {
  const last = item.purchaseHistory[item.purchaseHistory.length - 1];
  if (!last || new Date(last).getTime() !== at.getTime()) return undefined;
  const purchaseHistory = item.purchaseHistory.slice(0, -1);
  const prev = purchaseHistory[purchaseHistory.length - 1];
  if (!prev) return null;
  return {
    ...item,
    purchaseHistory,
    acquiredAt: prev,
    expiresAt: computeExpiry(prev, item.defaultFreshnessDays),
    cycleEstimateDays: cycleEstimateDays(purchaseHistory),
    // It was on the list because it was needed, and it still is.
    status: 'low',
    statusUpdatedAt: new Date(),
  };
}
