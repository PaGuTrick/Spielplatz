import Database from 'better-sqlite3'
import type { IEventStore, StoredEvent } from '../../core/interfaces/IEventStore.js'
import type { CloudEvent } from '../../core/types/CloudEvent.js'

export class SqliteEventStore implements IEventStore {
  private db: Database.Database

  constructor(dbPath: string) {
    this.db = new Database(dbPath)
    this.db.pragma('journal_mode = WAL')
    this.db.pragma('synchronous = NORMAL')
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS event_store (
        id     INTEGER PRIMARY KEY AUTOINCREMENT,
        stream TEXT    NOT NULL,
        ts     INTEGER NOT NULL,
        event  TEXT    NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_stream_id ON event_store (stream, id);
    `)
  }

  async append(stream: string, event: CloudEvent): Promise<void> {
    const stmt = this.db.prepare(
      'INSERT INTO event_store (stream, ts, event) VALUES (?, ?, ?)'
    )
    stmt.run(stream, Date.now(), JSON.stringify(event))
  }

  async *read(stream: string, fromId: number): AsyncIterable<StoredEvent> {
    const stmt = this.db.prepare(
      'SELECT id, stream, ts, event FROM event_store WHERE stream = ? AND id > ? ORDER BY id'
    )
    const rows = stmt.all(stream, fromId) as Array<{
      id: number
      stream: string
      ts: number
      event: string
    }>
    for (const row of rows) {
      yield {
        id:     row.id,
        stream: row.stream,
        ts:     row.ts,
        event:  JSON.parse(row.event) as CloudEvent,
      }
    }
  }

  async *readAll(fromId: number): AsyncIterable<StoredEvent> {
    const stmt = this.db.prepare(
      'SELECT id, stream, ts, event FROM event_store WHERE id > ? ORDER BY id'
    )
    const rows = stmt.all(fromId) as Array<{
      id: number
      stream: string
      ts: number
      event: string
    }>
    for (const row of rows) {
      yield {
        id:     row.id,
        stream: row.stream,
        ts:     row.ts,
        event:  JSON.parse(row.event) as CloudEvent,
      }
    }
  }

  async getLatestId(stream: string): Promise<number> {
    const stmt = this.db.prepare(
      'SELECT MAX(id) as maxId FROM event_store WHERE stream = ?'
    )
    const row = stmt.get(stream) as { maxId: number | null }
    return row.maxId ?? 0
  }

  close(): void {
    this.db.close()
  }
}
