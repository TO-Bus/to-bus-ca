import type { DBSchema } from "idb";

import { createIndexedDbEntityStore, openIndexedDb } from "./indexedDb.js";

interface TTCRoute {
  tag: string;
  title: string;
  [key: string]: unknown;
}

interface TTCRoutesDb extends DBSchema {
  routes: {
    key: string;
    value: TTCRoute;
    indexes: {
      tag: string;
      title: string;
    };
  };
}

const dbPromise = openIndexedDb<TTCRoutesDb>("TTCRoutes", 1, {
  upgrade(db) {
    const store = db.createObjectStore("routes", {
      keyPath: "tag",
    });
    store.createIndex("tag", "tag");
    store.createIndex("title", "title");
  },
});

const routesStore = createIndexedDbEntityStore(dbPromise, "routes");

export async function getRoute(key: string) {
  return routesStore.get(key);
}
export async function addRoute(val: TTCRoute) {
  return routesStore.put(val);
}
export async function addRoutes(vals: TTCRoute[]) {
  await routesStore.replace(vals);
}
export async function del(key: string) {
  return routesStore.del(key);
}
export async function clear() {
  return routesStore.clear();
}
export async function keys() {
  return routesStore.keys();
}
export async function getSize() {
  return routesStore.getSize();
}
