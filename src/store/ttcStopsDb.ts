import type { DBSchema } from "idb";

import { distanceOfTwoCoordinates } from "../components/nearby/coordinate-utils.js";
import type { StopWithDistance } from "../models/db.js";
import { createIndexedDbEntityStore, openIndexedDb } from "./indexedDb.js";

interface TTCStop extends DBSchema {
  stops: {
    key: string;
    value: {
      id: string;
      stopId: string;
      lat: number;
      lon: number;
      tag: string;
      title: string;
      lines: string[];
      directions: string;
    };
    indexes: { stopId: string; lat: number; lon: number; tag: string };
  };
}

const dbPromise = openIndexedDb<TTCStop>("TTCStops", 2, {
  upgrade(db, oldVersion, _newVersion, transaction) {
    let store: ReturnType<typeof db.createObjectStore>;

    if (oldVersion < 1) {
      store = db.createObjectStore("stops", { keyPath: "id" });
    } else {
      store = transaction.objectStore("stops");
    }

    if ((oldVersion ?? 0) < 1) {
      store.createIndex("lat", "lat");
      store.createIndex("lon", "lon");
    }
    if (oldVersion < 2) {
      if (!store.indexNames.contains("tag")) {
        store.createIndex("tag", "tag");
      }
      if (!store.indexNames.contains("stopId")) {
        store.createIndex("stopId", "stopId");
      }
    }
  },
});

const stopsStore = createIndexedDbEntityStore(dbPromise, "stops");

// Done with Google Gemini
export async function getStopsWithinRange(
  lat: number,
  lon: number,
  range: number
): Promise<StopWithDistance[]> {
  const store = (await dbPromise)
    .transaction("stops", "readonly")
    .objectStore("stops");

  const results = [];

  const lowerLat = lat - range;
  const upperLat = lat + range;
  const lowerLon = lon - range;
  const upperLon = lon + range;

  const latIndex = store.index("lat");
  const latCursor = await latIndex.openCursor(
    IDBKeyRange.bound(lowerLat, upperLat)
  );

  let cursor = latCursor;

  while (cursor) {
    const stop = cursor.value;
    if (stop.lon >= lowerLon && stop.lon <= upperLon) {
      // Basic distance check (can be improved with Haversine formula)
      const distance = Math.sqrt((stop.lat - lat) ** 2 + (stop.lon - lon) ** 2);
      // in meters
      // TODO: make the formula better / use libs
      const realDistance = distanceOfTwoCoordinates({ lat, lon }, stop);
      if (distance <= range) {
        results.push({ ...stop, distance, realDistance });
      }
    }
    cursor = await cursor.continue();
  }

  return results.sort((a, b) => a.realDistance - b.realDistance);
}

export async function getStopFromStopId(
  id: number
): Promise<TTCStop["stops"]["value"] | undefined> {
  const db = await dbPromise;
  const indexes = db.transaction("stops").objectStore("stops").indexNames;
  if (indexes.contains("stopId")) {
    return db.getFromIndex("stops", "stopId", id.toString());
  }
  return undefined;
}

export async function getStop(key: string) {
  return stopsStore.get(key);
}
export async function addStop(val: TTCStop["stops"]["value"]) {
  return stopsStore.put(val);
}
export async function addStops(vals: TTCStop["stops"]["value"][]) {
  await stopsStore.replace(vals, (item) => ({
    ...item,
    lon: Number.parseFloat(item.lon.toString()),
    lat: Number.parseFloat(item.lat.toString()),
  }));
}
export async function del(key: string) {
  return stopsStore.del(key);
}
export async function clear() {
  return stopsStore.clear();
}
export async function keys() {
  return stopsStore.keys();
}
export async function getSize() {
  return stopsStore.getSize();
}
