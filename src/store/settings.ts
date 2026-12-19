import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { SettingsItem, SettingsState } from "../models/etaObjects.js";
import {
  createLegacyCompatibleStorage,
  normalizeEntityState,
} from "./storage.js";

export interface SettingsStore extends SettingsState {
  changeSettings: (setting: SettingsItem) => void;
  removeSettings: (id: string) => void;
  clearSettings: () => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ids: [],
      entities: {},
      changeSettings: (setting) =>
        set((state) => {
          const ids = state.ids.includes(setting.id)
            ? state.ids
            : [...state.ids, setting.id];
          return {
            ids,
            entities: {
              ...(state.entities ?? {}),
              [setting.id]: setting,
            },
          };
        }),
      removeSettings: (id) =>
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
      clearSettings: () => set({ ids: [], entities: {} }),
    }),
    {
      name: "appSettings",
      version: 1,
      storage: createLegacyCompatibleStorage<string, SettingsItem>(),
      partialize: (state) => ({ ids: state.ids, entities: state.entities }),
      migrate: (persistedState) =>
        normalizeEntityState<string, SettingsItem>(persistedState),
    }
  )
);
