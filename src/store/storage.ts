import type { PersistStorage, StorageValue } from "zustand/middleware";

export interface EntityState<Id extends string | number, T> {
  ids: Id[];
  entities: Record<Id, T>;
}

/**
 * Normalizes persisted entity-adapter-shaped state so legacy empty `{}` or
 * partial objects always produce valid `{ ids, entities }`.
 */
export function normalizeEntityState<Id extends string | number, T>(
  raw: unknown
): EntityState<Id, T> {
  if (raw && typeof raw === "object") {
    const record = raw as Partial<EntityState<Id, T>>;
    const entities =
      record.entities &&
      typeof record.entities === "object" &&
      !Array.isArray(record.entities)
        ? record.entities
        : ({} as Record<Id, T>);
    const ids = Array.isArray(record.ids)
      ? record.ids.filter((id) => Object.hasOwn(entities, id))
      : [];
    return { ids, entities };
  }
  return { ids: [], entities: {} as Record<Id, T> };
}

/**
 * Creates a Zustand PersistStorage backed by localStorage that reads both
 * Zustand's `{ state, version }` envelope and legacy Redux EntityAdapter JSON
 * (`{ ids, entities }`) without losing previously downloaded data.
 */
export function createLegacyCompatibleStorage<
  Id extends string | number,
  T,
>(): PersistStorage<EntityState<Id, T>> {
  return {
    getItem: (name) => {
      try {
        const raw = window.localStorage.getItem(name);
        if (raw === null) {
          return null;
        }
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && "state" in parsed) {
          const storageValue = parsed as StorageValue<unknown>;
          return {
            state: normalizeEntityState<Id, T>(storageValue.state),
            version:
              typeof storageValue.version === "number"
                ? storageValue.version
                : 0,
          };
        }
        // Legacy Redux EntityAdapter format stored directly at top level.
        return {
          state: normalizeEntityState<Id, T>(parsed),
          version: 0,
        };
      } catch (err) {
        console.error(`Failed to load ${name} from localStorage`, err);
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        window.localStorage.setItem(name, JSON.stringify(value));
      } catch (err) {
        console.error(`Failed to save ${name} to localStorage`, err);
      }
    },
    removeItem: (name) => {
      try {
        window.localStorage.removeItem(name);
      } catch (err) {
        console.error(`Failed to remove ${name} from localStorage`, err);
      }
    },
  };
}
