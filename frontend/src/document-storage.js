const databaseName = 'zhixue-ai.documents';
const storeName = 'uploads';
let database;

function openDatabase() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const request = globalThis.indexedDB.open(databaseName, 1);
      let blocked = false;
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore(storeName, { keyPath: ['subjectId', 'key'] });
        store.createIndex('subjectId', 'subjectId');
      };
      request.onblocked = () => {
        blocked = true;
        reject(new Error('IndexedDB open blocked'));
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const connection = request.result;
        if (blocked) {
          connection.close();
          return;
        }
        function resetConnection() {
          connection.close();
          database = undefined;
        }
        connection.onversionchange = resetConnection;
        connection.onclose = resetConnection;
        resolve(connection);
      };
    }).catch((error) => {
      database = undefined;
      throw error;
    });
  }
  return database;
}

async function transact(mode, run) {
  const connection = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = mode === 'readwrite'
      ? connection.transaction(storeName, mode, { durability: 'strict' })
      : connection.transaction(storeName, mode);
    transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction aborted'));
    const request = run(transaction.objectStore(storeName));
    transaction.oncomplete = () => resolve(request.result);
  });
}

export function readUploadedDocuments() {
  return transact('readonly', (store) => store.getAll());
}

export function saveUploadedDocument(document) {
  return transact('readwrite', (store) => store.put(document));
}

export function removeSubjectDocuments(subjectId) {
  return transact('readwrite', (store) => {
    const request = store.index('subjectId').openCursor(subjectId);
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };
    return request;
  });
}
