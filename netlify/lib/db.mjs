export function getDB() {
  const db = globalThis.__CF_ENV__ && globalThis.__CF_ENV__.DB;
  if (!db) {
    throw new Error("D1 binding DB is not configured for this Pages project.");
  }
  return db;
}
