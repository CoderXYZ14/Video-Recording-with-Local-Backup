import Dexie, { type EntityTable } from "dexie"

export interface StoredVideo {
  id: string
  blob: Blob
  status: "pending" | "uploaded" | "failed"
  createdAt: number
}

const db = new Dexie("video-db") as Dexie & {
  videos: EntityTable<StoredVideo, "id">
}

db.version(1).stores({
  videos: "id, createdAt, status",
})

export { db }
