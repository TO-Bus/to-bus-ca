import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { SubwayDbState, SubwayDbStop } from "../models/etaObjects.js";
import {
  createLegacyCompatibleStorage,
  normalizeEntityState,
} from "./storage.js";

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
      storage: createLegacyCompatibleStorage<number, SubwayDbStop>(),
      partialize: (state) => ({ ids: state.ids, entities: state.entities }),
      migrate: (persistedState) =>
        normalizeEntityState<number, SubwayDbStop>(persistedState),
    }
  )
);
