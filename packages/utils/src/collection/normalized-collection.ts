export interface NormalizedCollection<Entity extends { id: string }> {
  readonly byId: Readonly<Record<string, Entity>>;
  readonly allIds: readonly string[];
}

export function normalizeCollection<Entity extends { id: string }>(
  items: readonly Entity[],
): NormalizedCollection<Entity> {
  const byId: Record<string, Entity> = {};
  const allIds: string[] = [];

  for (const item of items) {
    if (!(item.id in byId)) {
      allIds.push(item.id);
    }
    byId[item.id] = item;
  }

  return { byId, allIds };
}

export function selectEntityById<Entity extends { id: string }>(
  collection: NormalizedCollection<Entity>,
  id: string | null | undefined,
): Entity | undefined {
  if (!id) {
    return undefined;
  }
  return collection.byId[id];
}

export function selectAllEntities<Entity extends { id: string }>(
  collection: NormalizedCollection<Entity>,
): Entity[] {
  const entities: Entity[] = [];
  for (const id of collection.allIds) {
    const entity = collection.byId[id];
    if (entity !== undefined) {
      entities.push(entity);
    }
  }
  return entities;
}

export function upsertEntity<Entity extends { id: string }>(
  collection: NormalizedCollection<Entity>,
  entity: Entity,
): NormalizedCollection<Entity> {
  const hasExisting = entity.id in collection.byId;
  return {
    byId: { ...collection.byId, [entity.id]: entity },
    allIds: hasExisting ? collection.allIds : [...collection.allIds, entity.id],
  };
}

export function removeEntity<Entity extends { id: string }>(
  collection: NormalizedCollection<Entity>,
  id: string,
): NormalizedCollection<Entity> {
  if (!(id in collection.byId)) {
    return collection;
  }
  const nextById: Record<string, Entity> = { ...collection.byId };
  delete nextById[id];
  return {
    byId: nextById,
    allIds: collection.allIds.filter((existingId) => existingId !== id),
  };
}
