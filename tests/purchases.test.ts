import { describe, it, expect } from 'vitest';
import { pantryIndexFor, samePantryName, withoutPurchase } from '../src/lib/purchases';
import type { PantryItem } from '../src/types';

const item = (canonicalName: string, purchaseHistory: Date[]): PantryItem => ({
  id: canonicalName,
  canonicalName,
  location: 'pantry',
  isStaple: false,
  acquiredAt: purchaseHistory[purchaseHistory.length - 1]!,
  defaultFreshnessDays: 30,
  purchaseHistory,
  status: 'fine',
}) as PantryItem;

describe('which pantry row a purchase lands on', () => {
  it('does not file butter under buttermilk', () => {
    expect(samePantryName('butter', 'buttermilk')).toBe(false);
    expect(pantryIndexFor('butter', [{ canonicalName: 'buttermilk' }])).toBe(-1);
  });
  it('still matches plurals and longer names', () => {
    expect(samePantryName('lemon', 'Lemons')).toBe(true);
    expect(samePantryName('tomatoes', 'tomato')).toBe(true);
    expect(samePantryName('salt', 'salt flakes')).toBe(true);
  });
  it('prefers an exact name over an earlier close one', () => {
    expect(pantryIndexFor('salt', [{ canonicalName: 'salt flakes' }, { canonicalName: 'Salt' }])).toBe(1);
  });
});

describe('restoring a cart push takes the purchase back', () => {
  const before = new Date('2026-12-01T12:00:00Z');
  const push = new Date('2026-12-24T12:00:00Z');
  it('drops a row the push created', () => {
    expect(withoutPurchase(item('pine nuts', [push]), push)).toBeNull();
  });
  it('puts an existing row back to its last purchase, marked low', () => {
    const got = withoutPurchase(item('olive oil', [before, push]), push)!;
    expect(got.purchaseHistory).toEqual([before]);
    expect(got.acquiredAt).toEqual(before);
    expect(got.status).toBe('low');
  });
  it('leaves a row alone when it was bought again since', () => {
    const later = new Date('2026-12-25T12:00:00Z');
    expect(withoutPurchase(item('olive oil', [push, later]), push)).toBeUndefined();
  });
});
