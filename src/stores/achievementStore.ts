/**
 * 解除記録の保存（IndexedDB）
 *
 * - records: 解除した実績の記録（日付・メモ）。記録がある＝解除済み
 * - photos:  写真（縮小したBlob）。一覧で毎回読み込まないよう記録とは別に保存
 *
 * 記録は起動時に全部メモリに読み込み、画面からは reactive な Map として使います。
 */
import { reactive, ref } from 'vue'

export interface UserRecord {
  achievementId: string
  date: string // 'YYYY-MM-DD'
  memo: string
  hasPhoto: boolean
  updatedAt: number
}

interface PhotoRow {
  achievementId: string
  blob: Blob
}

const DB_NAME = 'achievement-app'
const DB_VERSION = 1

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains('records')) {
          db.createObjectStore('records', { keyPath: 'achievementId' })
        }
        if (!db.objectStoreNames.contains('photos')) {
          db.createObjectStore('photos', { keyPath: 'achievementId' })
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }
  return dbPromise
}

function promisify<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

/** 解除済みの記録（achievementId → 記録） */
export const records = reactive(new Map<string, UserRecord>())
export const loaded = ref(false)
export const loadError = ref('')

let loadingPromise: Promise<void> | null = null

export function loadRecords(): Promise<void> {
  if (!loadingPromise) {
    loadingPromise = (async () => {
      try {
        const db = await openDb()
        const tx = db.transaction('records', 'readonly')
        const rows = await promisify(tx.objectStore('records').getAll() as IDBRequest<UserRecord[]>)
        records.clear()
        for (const row of rows) records.set(row.achievementId, row)
      } catch (e) {
        loadError.value = '保存データを読み込めませんでした（プライベートブラウズでは保存できないことがあります）'
        console.error(e)
      } finally {
        loaded.value = true
      }
    })()
  }
  return loadingPromise
}

export function isUnlocked(id: string): boolean {
  return records.has(id)
}

/**
 * 記録を保存する（＝解除する）
 * @param photo Blob: 写真を保存 / null: 写真を削除 / undefined: 写真は変更しない
 */
export async function saveRecord(
  input: { achievementId: string; date: string; memo: string },
  photo?: Blob | null,
): Promise<void> {
  const prev = records.get(input.achievementId)
  const hasPhoto = photo === undefined ? (prev?.hasPhoto ?? false) : photo !== null
  const record: UserRecord = { ...input, hasPhoto, updatedAt: Date.now() }

  const db = await openDb()
  const tx = db.transaction(['records', 'photos'], 'readwrite')
  tx.objectStore('records').put(record)
  if (photo) tx.objectStore('photos').put({ achievementId: input.achievementId, blob: photo } satisfies PhotoRow)
  if (photo === null) tx.objectStore('photos').delete(input.achievementId)
  await transactionDone(tx)

  records.set(record.achievementId, record)
}

/** 解除を取り消す（記録と写真を削除） */
export async function deleteRecord(achievementId: string): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(['records', 'photos'], 'readwrite')
  tx.objectStore('records').delete(achievementId)
  tx.objectStore('photos').delete(achievementId)
  await transactionDone(tx)
  records.delete(achievementId)
}

export async function getPhoto(achievementId: string): Promise<Blob | undefined> {
  const db = await openDb()
  const tx = db.transaction('photos', 'readonly')
  const row = await promisify(tx.objectStore('photos').get(achievementId) as IDBRequest<PhotoRow | undefined>)
  return row?.blob
}

// ---------- バックアップ（書き出し・読み込み） ----------

interface BackupFile {
  app: 'achievement-app'
  version: 1
  exportedAt: string
  records: (UserRecord & { photo?: string })[]
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  return (await fetch(dataUrl)).blob()
}

/** すべての記録と写真を1つのJSONファイルにする */
export async function exportBackup(): Promise<Blob> {
  const rows: BackupFile['records'] = []
  for (const record of records.values()) {
    const photo = record.hasPhoto ? await getPhoto(record.achievementId) : undefined
    rows.push({ ...record, ...(photo ? { photo: await blobToDataUrl(photo) } : {}) })
  }
  const file: BackupFile = {
    app: 'achievement-app',
    version: 1,
    exportedAt: new Date().toISOString(),
    records: rows,
  }
  return new Blob([JSON.stringify(file)], { type: 'application/json' })
}

/** バックアップを読み込む（同じ実績の記録は上書き）。読み込んだ件数を返す */
export async function importBackup(file: File): Promise<number> {
  const data = JSON.parse(await file.text()) as BackupFile
  if (data.app !== 'achievement-app' || !Array.isArray(data.records)) {
    throw new Error('このアプリのバックアップファイルではありません')
  }
  let count = 0
  for (const row of data.records) {
    if (typeof row.achievementId !== 'string') continue
    const photo = row.photo ? await dataUrlToBlob(row.photo) : null
    await saveRecord({ achievementId: row.achievementId, date: row.date ?? '', memo: row.memo ?? '' }, photo)
    count++
  }
  return count
}
