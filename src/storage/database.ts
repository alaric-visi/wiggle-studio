/** Wait for the browser's database to answer. */
export function answer<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** A database that is opened when first needed, and set up if it is new. */
export function database(name: string, setUp: (db: IDBDatabase) => void): () => Promise<IDBDatabase> {
  let opened: Promise<IDBDatabase> | null = null;
  return () => {
    if (!opened) {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => setUp(request.result);
      opened = answer(request);
      // Allow another try later if this one fails.
      opened.catch(() => { opened = null; });
    }
    return opened;
  };
}
