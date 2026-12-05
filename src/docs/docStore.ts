/** Saved documents, persisted in IndexedDB (falls back to memory when unavailable). */

export interface StoredDoc {
  id: string
  title: string
  markdown: string
  updatedAt: number
}

export type DocMeta = Pick<StoredDoc, 'id' | 'title' | 'updatedAt'>

const DB_NAME = 'markdown-preview'
const STORE = 'docs'
const memory = new Map<string, StoredDoc>()

let dbPromise: Promise<IDBDatabase | null> | null = null

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null)
    try {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => {
        console.warn('IndexedDB unavailable; documents will not persist', req.error)
        resolve(null)
      }
      req.onblocked = () => resolve(null)
    } catch (err) {
      console.warn('IndexedDB unavailable; documents will not persist', err)
      resolve(null)
    }
  })
  return dbPromise
}

function request<T>(db: IDBDatabase, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = run(tx.objectStore(STORE))
    tx.oncomplete = () => resolve(req.result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

/** First heading or non-empty line of the markdown, stripped of syntax. */
export function deriveTitle(markdown: string): string {
  for (const raw of markdown.split('\n')) {
    const line = raw
      .replace(/^\s*(#{1,6}\s+|>\s*|[-*+]\s+(\[[ xX]\]\s+)?|\d+[.)]\s+)/, '')
      .replace(/[*_`~[\]]/g, '')
      .trim()
    if (line && !/^(-{3,}|`{3}.*|\|.*\|)$/.test(line)) return line.length > 60 ? `${line.slice(0, 60)}…` : line
  }
  return 'Untitled'
}

export async function listDocs(): Promise<DocMeta[]> {
  const db = await openDb()
  const all = db ? await request<StoredDoc[]>(db, 'readonly', (s) => s.getAll()) : [...memory.values()]
  return all
    .map(({ id, title, updatedAt }) => ({ id, title, updatedAt }))
    .sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getDoc(id: string): Promise<StoredDoc | undefined> {
  const db = await openDb()
  return db ? request<StoredDoc | undefined>(db, 'readonly', (s) => s.get(id)) : memory.get(id)
}

export async function putDoc(id: string, markdown: string): Promise<DocMeta> {
  const doc: StoredDoc = { id, markdown, title: deriveTitle(markdown), updatedAt: Date.now() }
  const db = await openDb()
  if (db) await request(db, 'readwrite', (s) => s.put(doc))
  else memory.set(id, doc)
  return { id, title: doc.title, updatedAt: doc.updatedAt }
}

export async function deleteDoc(id: string): Promise<void> {
  const db = await openDb()
  if (db) await request(db, 'readwrite', (s) => s.delete(id))
  else memory.delete(id)
}

export function newDocId(): string {
  return crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}
