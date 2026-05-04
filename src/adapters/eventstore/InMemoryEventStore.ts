import type { IEventStore, StoredEvent } from '../../core/interfaces/IEventStore.js'
import type { CloudEvent } from '../../core/types/CloudEvent.js'

export class InMemoryEventStore implements IEventStore {
  private events: StoredEvent[] = []
  private nextId = 1

  async append(stream: string, event: CloudEvent): Promise<void> {
    const stored: StoredEvent = {
      id:     this.nextId++,
      stream,
      ts:     Date.now(),
      event,
    }
    this.events.push(stored)
  }

  async *read(stream: string, fromId: number): AsyncIterable<StoredEvent> {
    for (const stored of this.events) {
      if (stored.stream === stream && stored.id > fromId) {
        yield stored
      }
    }
  }

  async *readAll(fromId: number): AsyncIterable<StoredEvent> {
    for (const stored of this.events) {
      if (stored.id > fromId) {
        yield stored
      }
    }
  }

  async getLatestId(stream: string): Promise<number> {
    let latest = 0
    for (const stored of this.events) {
      if (stored.stream === stream && stored.id > latest) {
        latest = stored.id
      }
    }
    return latest
  }
}
