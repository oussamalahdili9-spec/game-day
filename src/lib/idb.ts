/**
 * Small promise wrapper around IndexedDB. The browser database holds question
 * sets and pictures, which can be far bigger than localStorage allows.
 */
const DB_NAME = "gameday";
const DB_VERSION = 1;
export type StoreName = "sets" | "media";

let dbPromise: Promise<IDBDatabase> | null = null;

export function idbAvailable(): boolean {
  return typeof window !== "undefined" && "indexedDB" in window && !!window.indexedDB;
}

function openDB(): Promise<IDBDatabase> {
  if (!idbAvailable()) return Promise.reject(new Error("IndexedDB is not available"));
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("sets")) db.createObjectStore("sets", { keyPath: "id" });
        if (!db.objectStoreNames.contains("media")) db.createObjectStore("media", { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error ?? new Error("Could not open the browser database"));
      };
      req.onblocked = () => reject(new Error("The browser database is busy in another tab"));
    });
  }
  return dbPromise;
}

function run<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = () => reject(tx.error ?? req.error);
        tx.onabort = () => reject(tx.error ?? new Error("Saving was cancelled. The browser may be out of space."));
      }),
  );
}

export const idbGet = <T>(store: StoreName, key: string) => run<T | undefined>(store, "readonly", (s) => s.get(key));
export const idbGetAll = <T>(store: StoreName) => run<T[]>(store, "readonly", (s) => s.getAll());
export const idbKeys = (store: StoreName) => run<IDBValidKey[]>(store, "readonly", (s) => s.getAllKeys());
export const idbPut = (store: StoreName, value: unknown) => run<IDBValidKey>(store, "readwrite", (s) => s.put(value));
export const idbDelete = (store: StoreName, key: string) => run<undefined>(store, "readwrite", (s) => s.delete(key));
