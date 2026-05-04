import type { CloudEvent } from '../types/CloudEvent.js'

export interface IEventStore {
  append(stream: string, event: CloudEvent): Promise<void>
  read(stream: string, fromId: number): AsyncIterable<StoredEvent>
  readAll(fromId: number): AsyncIterable<StoredEvent>
  getLatestId(stream: string): Promise<number>
}

export interface StoredEvent {
  id:     number
  stream: string
  ts:     number
  event:  CloudEvent
}
