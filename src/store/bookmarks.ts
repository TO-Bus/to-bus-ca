import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { StopBookmark, StopBookmarksState } from "../models/etaObjects.js";
import {
  createLegacyCompatibleStorage,
  normalizeEntityState,
} from "./storage.js";

export interface StopBookmarksStore extends StopBookmarksState {
  addStopBookmark: (bookmark: StopBookmark) => void;
  editStopBookmark: (id: number, changes: Partial<StopBookmark>) => void;
  removeStopBookmark: (id: number) => void;
  clearStopBookmarks: () => void;
}

export const useStopBookmarksStore = create<StopBookmarksStore>()(
  persist(
    (set) => ({
      ids: [],
      entities: {},
      addStopBookmark: (bookmark) =>
        set((state) => {
          if (state.entities?.[bookmark.stopId]) {
            return state;
          }
          const ids = [...state.ids, bookmark.stopId].sort((a, b) => a - b);
          return {
            ids,
            entities: {
              ...(state.entities ?? {}),
              [bookmark.stopId]: bookmark,
            },
          };
        }),
      editStopBookmark: (id, changes) =>
        set((state) => {
          const existing = state.entities?.[id];
          if (!existing) {
            return state;
          }
          return {
            entities: {
              ...(state.entities ?? {}),
              [id]: {
                ...existing,
                ...changes,
              },
            },
          };
        }),
      removeStopBookmark: (id) =>
        set((state) => {
          const entities = state.entities ?? {};
          if (!entities[id]) {
            return state;
          }
          const { [id]: _, ...restEntities } = entities;
          return {
            ids: state.ids.filter((itemId) => itemId !== id),
            entities: restEntities,
          };
        }),
      clearStopBookmarks: () => set({ ids: [], entities: {} }),
    }),
    {
      name: "stopBookmarks",
      version: 1,
      storage: createLegacyCompatibleStorage<number, StopBookmark>(),
      partialize: (state) => ({ ids: state.ids, entities: state.entities }),
      migrate: (persistedState) =>
        normalizeEntityState<number, StopBookmark>(persistedState),
    }
  )
);
