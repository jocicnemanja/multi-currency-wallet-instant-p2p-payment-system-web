import { describe, expect, it } from 'vitest';
import {
  normalizeCollection,
  removeEntity,
  selectAllEntities,
  selectEntityById,
  upsertEntity,
} from './normalized-collection';

interface SampleItem {
  readonly id: string;
  readonly name: string;
}

describe('normalized-collection', () => {
  it('normalizes items and preserves insertion order for O(1) lookup', () => {
    const items: SampleItem[] = [
      { id: 'a', name: 'Alpha' },
      { id: 'b', name: 'Beta' },
    ];
    const collection = normalizeCollection(items);

    expect(collection.allIds).toEqual(['a', 'b']);
    expect(selectEntityById(collection, 'b')).toEqual({ id: 'b', name: 'Beta' });
    expect(selectEntityById(collection, 'missing')).toBeUndefined();
    expect(selectAllEntities(collection)).toEqual(items);
  });

  it('upserts and removes entities immutably', () => {
    const base = normalizeCollection<SampleItem>([{ id: 'a', name: 'Alpha' }]);
    const added = upsertEntity(base, { id: 'b', name: 'Beta' });
    const updated = upsertEntity(added, { id: 'a', name: 'Alpha 2' });
    const removed = removeEntity(updated, 'a');

    expect(base.allIds).toEqual(['a']);
    expect(updated.allIds).toEqual(['a', 'b']);
    expect(selectEntityById(updated, 'a')?.name).toBe('Alpha 2');
    expect(removed.allIds).toEqual(['b']);
  });
});
