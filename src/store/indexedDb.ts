import {
  type DBSchema,
  type IDBPDatabase,
  type OpenDBCallbacks,
  openDB,
  type StoreKey,
  type StoreNames,
  type StoreValue,
} from "idb";

export function openIndexedDb<DbSchema extends DBSchema>(
  name: string,
  version: number,
  callbacks: OpenDBCallbacks<DbSchema>
): Promise<IDBPDatabase<DbSchema>> {
  return openDB<DbSchema>(name, version, callbacks);
}

export function createIndexedDbEntityStore<
  DbSchema extends DBSchema,
  StoreName extends StoreNames<DbSchema>,
>(
  dbPromise:
    | Promise<IDBPDatabase<DbSchema>>
    | (() => Promise<IDBPDatabase<DbSchema>>),
  storeName: StoreName
) {
  type Key = StoreKey<DbSchema, StoreName>;
  type Value = StoreValue<DbSchema, StoreName>;
  const getDbPromise = () =>
    typeof dbPromise === "function" ? dbPromise() : dbPromise;

  return {
    get(key: Key) {
      return getDbPromise().then((db) => db.get(storeName, key));
    },
    getAll() {
      return getDbPromise().then((db) => db.getAll(storeName));
    },
    put(value: Value, key?: Key) {
      return getDbPromise().then((db) =>
        key === undefined
          ? db.put(storeName, value)
          : db.put(storeName, value, key)
      );
    },
    async replace(values: Value[], transform?: (value: Value) => Value) {
      const db = await getDbPromise();
      const transaction = db.transaction(storeName, "readwrite");
      const store = transaction.objectStore(storeName);

      await store.clear();
      await Promise.all(
        values.map((value) => store.put(transform ? transform(value) : value))
      );
      await transaction.done;
    },
    del(key: Key) {
      return getDbPromise().then((db) => db.delete(storeName, key));
    },
    clear() {
      return getDbPromise().then((db) => db.clear(storeName));
    },
    keys() {
      return getDbPromise().then((db) => db.getAllKeys(storeName));
    },
    getSize() {
      return getDbPromise().then((db) => db.count(storeName));
    },
  };
}
