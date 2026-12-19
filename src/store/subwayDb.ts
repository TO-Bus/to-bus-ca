import type { DBSchema, IDBPDatabase } from "idb";
import { create } from "zustand";
import type { PersistStorage } from "zustand/middleware";
import { persist } from "zustand/middleware";

import type { SubwayDbState, SubwayDbStop } from "../models/etaObjects.js";
import { createIndexedDbEntityStore, openIndexedDb } from "./indexedDb.js";
import {
  createLegacyCompatibleStorage,
  normalizeEntityState,
} from "./storage.js";

interface SubwayStopsDb extends DBSchema {
  metadata: {
    key: string;
    value: number[];
  };
  stops: {
    key: number;
    value: SubwayDbStop;
  };
}

let dbPromise: Promise<IDBPDatabase<SubwayStopsDb>>;

function getDb() {
  dbPromise ??= openIndexedDb<SubwayStopsDb>("TTCSubwayStops", 1, {
    upgrade(db) {
      db.createObjectStore("metadata");
      db.createObjectStore("stops", { keyPath: "id" });
    },
  });
  return dbPromise;
}

const subwayStopsStore = createIndexedDbEntityStore(getDb, "stops");
const subwayMetadataStore = createIndexedDbEntityStore(getDb, "metadata");

function createSubwayDbStorage(): PersistStorage<SubwayDbState> {
  const legacyStorage = createLegacyCompatibleStorage<number, SubwayDbStop>();
  let writeQueue = Promise.resolve();

  return {
    getItem: async (name) => {
      try {
        const [stops, ids] = await Promise.all([
          subwayStopsStore.getAll(),
          subwayMetadataStore.get("ids"),
        ]);

        if (stops.length > 0) {
          await legacyStorage.removeItem(name);
          return {
            state: normalizeEntityState({
              ids: ids ?? stops.map((stop) => stop.id),
              entities: Object.fromEntries(
                stops.map((stop) => [stop.id, stop])
              ),
            }),
            version: 1,
          };
        }

        const legacyValue = await legacyStorage.getItem(name);
        if (!legacyValue) {
          return null;
        }

        const state = normalizeEntityState<number, SubwayDbStop>(
          legacyValue.state
        );
        await writeState(state);
        await legacyStorage.removeItem(name);
        return { state, version: legacyValue.version ?? 0 };
      } catch (error) {
        console.error("Failed to read subwayDb from IndexedDB", error);
        throw error;
      }
    },
    setItem: (name, value) => {
      const write = writeQueue.then(async () => {
        const state = normalizeEntityState<number, SubwayDbStop>(value.state);
        await writeState(state);
      });
      writeQueue = write.catch((error: unknown) => {
        console.error(`Failed to save ${name} to IndexedDB`, error);
      });
      return write;
    },
    removeItem: (name) => {
      const remove = writeQueue.then(async () => {
        try {
          await Promise.all([
            subwayMetadataStore.clear(),
            subwayStopsStore.clear(),
            legacyStorage.removeItem(name),
          ]);
        } catch (error) {
          console.error(`Failed to remove ${name} from IndexedDB`, error);
          throw error;
        }
      });
      writeQueue = remove.catch((error: unknown) => {
        console.error(`Failed to remove ${name} from IndexedDB`, error);
      });
      return remove;
    },
  };
}

async function writeState(state: SubwayDbState): Promise<void> {
  const stops = state.ids.flatMap((id) => {
    const stop = state.entities[id];
    return stop ? [stop] : [];
  });

  await subwayStopsStore.replace(stops);
  await subwayMetadataStore.put(state.ids, "ids");
}

export interface SubwayDbStore extends SubwayDbState {
  addStop: (stop: SubwayDbStop) => void;
  addStops: (stops: SubwayDbStop[]) => void;
  clearStops: () => void;
}

export const useSubwayDbStore = create<SubwayDbStore>()(
  persist(
    (set) => ({
      ids: [],
      entities: {},
      addStop: (stop) =>
        set((state) => {
          const ids = state.ids.includes(stop.id)
            ? state.ids
            : [...state.ids, stop.id];
          return {
            ids,
            entities: {
              ...state.entities,
              [stop.id]: stop,
            },
          };
        }),
      addStops: (stops) =>
        set((state) => {
          if (stops.length === 0) {
            return state;
          }
          const idSet = new Set(state.ids);
          const nextIds = [...state.ids];
          const nextEntities = { ...state.entities };
          for (const stop of stops) {
            if (!idSet.has(stop.id)) {
              idSet.add(stop.id);
              nextIds.push(stop.id);
            }
            nextEntities[stop.id] = stop;
          }
          return {
            ids: nextIds,
            entities: nextEntities,
          };
        }),
      clearStops: () => set({ ids: [], entities: {} }),
    }),
    {
      name: "subwayDb",
      version: 1,
      storage: createSubwayDbStorage(),
      partialize: (state) => ({ ids: state.ids, entities: state.entities }),
      migrate: (persistedState) =>
        normalizeEntityState<number, SubwayDbStop>(persistedState),
    }
  )
);
