import { openDB } from "idb";
import { beforeEach, describe, expect, it } from "vitest";

import type { StopBookmark } from "../models/etaObjects.js";
import {
  useSettingsStore,
  useStopBookmarksStore,
  useSubwayDbStore,
} from "./index.js";

describe("Zustand stores with legacy localStorage compatibility", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useStopBookmarksStore.setState({ ids: [], entities: {} });
    useSettingsStore.setState({ ids: [], entities: {} });
    useSubwayDbStore.setState({ ids: [], entities: {} });
  });

  it("hydrates stopBookmarks from legacy Redux localStorage format and supports CRUD", async () => {
    const legacyBookmark: StopBookmark = {
      stopId: 1234,
      name: "Yonge St at Bloor St",
      ttcId: 1234,
      lines: ["97", "320"],
    };

    window.localStorage.setItem(
      "stopBookmarks",
      JSON.stringify({
        ids: [1234],
        entities: { 1234: legacyBookmark },
      })
    );

    await useStopBookmarksStore.persist.rehydrate();

    expect(useStopBookmarksStore.getState().ids).toEqual([1234]);
    expect(useStopBookmarksStore.getState().entities[1234]).toEqual(
      legacyBookmark
    );

    useStopBookmarksStore.getState().addStopBookmark({
      stopId: 500,
      name: "Spadina Station",
      ttcId: 500,
      lines: ["510"],
    });
    expect(useStopBookmarksStore.getState().ids).toEqual([500, 1234]);

    // addOne semantics: ignore duplicate stopId
    useStopBookmarksStore.getState().addStopBookmark({
      stopId: 500,
      name: "Duplicate",
      ttcId: 500,
      lines: ["1"],
    });
    expect(useStopBookmarksStore.getState().entities[500]?.name).toBe(
      "Spadina Station"
    );

    useStopBookmarksStore
      .getState()
      .editStopBookmark(1234, { enabled: ["97"] });
    expect(useStopBookmarksStore.getState().entities[1234]?.enabled).toEqual([
      "97",
    ]);

    useStopBookmarksStore.getState().removeStopBookmark(500);
    expect(useStopBookmarksStore.getState().ids).toEqual([1234]);
    expect(useStopBookmarksStore.getState().entities[500]).toBeUndefined();

    useStopBookmarksStore.getState().clearStopBookmarks();
    expect(useStopBookmarksStore.getState().ids).toEqual([]);
    expect(useStopBookmarksStore.getState().entities).toEqual({});
  });

  it("hydrates appSettings from legacy Redux localStorage format", async () => {
    window.localStorage.setItem(
      "appSettings",
      JSON.stringify({
        ids: ["unifiedEta", "devMode"],
        entities: {
          unifiedEta: { id: "unifiedEta", name: "unifiedEta", value: "true" },
          devMode: { id: "devMode", name: "devMode", value: "false" },
        },
      })
    );

    await useSettingsStore.persist.rehydrate();

    expect(useSettingsStore.getState().entities.unifiedEta?.value).toBe("true");
    expect(useSettingsStore.getState().entities.devMode?.value).toBe("false");

    useSettingsStore.getState().changeSettings({
      id: "devMode",
      name: "devMode",
      value: "true",
    });
    expect(useSettingsStore.getState().entities.devMode?.value).toBe("true");
    expect(useSettingsStore.getState().ids).toEqual(["unifiedEta", "devMode"]);

    useSettingsStore.getState().removeSettings("devMode");
    expect(useSettingsStore.getState().ids).toEqual(["unifiedEta"]);
  });

  it("hydrates subwayDb from legacy Redux localStorage format and batches stops", async () => {
    window.localStorage.setItem(
      "subwayDb",
      JSON.stringify({
        ids: [13800],
        entities: {
          13800: {
            id: 13800,
            stop: {
              id: 13800,
              latitude: 43.6709,
              longitude: -79.3857,
              name: "Bloor-Yonge Station - Northbound Platform",
              code: "13800",
            },
          },
        },
      })
    );

    await useSubwayDbStore.persist.rehydrate();

    expect(useSubwayDbStore.getState().ids).toEqual([13800]);
    expect(useSubwayDbStore.getState().entities[13800]?.stop.name).toBe(
      "Bloor-Yonge Station - Northbound Platform"
    );
    expect(window.localStorage.getItem("subwayDb")).toBeNull();

    const db = await openDB("TTCSubwayStops", 1);
    expect(await db.get("stops", 13800)).toEqual(
      useSubwayDbStore.getState().entities[13800]
    );
    expect(await db.get("metadata", "ids")).toEqual([13800]);
    db.close();

    useSubwayDbStore.getState().addStops([
      {
        id: 13800,
        stop: {
          id: 13800,
          latitude: 43.6709,
          longitude: -79.3857,
          name: "Bloor-Yonge Station - Updated",
          code: "13800",
        },
      },
      {
        id: 13801,
        stop: {
          id: 13801,
          latitude: 43.672,
          longitude: -79.386,
          name: "Wellesley Station",
          code: "13801",
        },
      },
    ]);

    expect(useSubwayDbStore.getState().ids).toEqual([13800, 13801]);
    expect(useSubwayDbStore.getState().entities[13800]?.stop.name).toBe(
      "Bloor-Yonge Station - Updated"
    );
  });

  it("handles empty objects and invalid JSON gracefully", async () => {
    window.localStorage.setItem("stopBookmarks", "{}");
    window.localStorage.setItem("appSettings", "{not-valid-json");

    await useStopBookmarksStore.persist.rehydrate();
    await useSettingsStore.persist.rehydrate();

    expect(useStopBookmarksStore.getState().ids).toEqual([]);
    expect(useStopBookmarksStore.getState().entities).toEqual({});
    expect(useSettingsStore.getState().ids).toEqual([]);
    expect(useSettingsStore.getState().entities).toEqual({});

    window.localStorage.setItem(
      "appSettings",
      JSON.stringify({
        ids: ["defaultHomeTab"],
        entities: null,
      })
    );
    await useSettingsStore.persist.rehydrate();

    expect(useSettingsStore.getState().ids).toEqual([]);
    expect(useSettingsStore.getState().entities).toEqual({});
  });
});
