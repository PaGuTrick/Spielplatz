import type { ITransport } from '../../core/interfaces/ITransport.js'
import type { CloudEvent } from '../../core/types/CloudEvent.js'

export class InMemoryTransport implements ITransport {
  private handlers = new Map<string, Set<(event: CloudEvent) => void>>()
  private _published: CloudEvent[] = []

  async publish(event: CloudEvent): Promise<void> {
    this._published.push(event)
    const subject = event.subject ?? event.type

    // Call exact match handlers
    const subjectHandlers = this.handlers.get(subject)
    if (subjectHandlers) {
      for (const handler of subjectHandlers) {
        handler(event)
      }
    }

    // Also call handlers registered for the event type (for type-based subscriptions)
    if (subject !== event.type) {
      const typeHandlers = this.handlers.get(event.type)
      if (typeHandlers) {
        for (const handler of typeHandlers) {
          handler(event)
        }
      }
    }

    // Call wildcard handlers
    const wildcardHandlers = this.handlers.get('*')
    if (wildcardHandlers) {
      for (const handler of wildcardHandlers) {
        handler(event)
      }
    }
  }

  subscribe(subject: string, handler: (event: CloudEvent) => void): void {
    if (!this.handlers.has(subject)) {
      this.handlers.set(subject, new Set())
    }
    this.handlers.get(subject)!.add(handler)
  }

  unsubscribe(subject: string, handler: (event: CloudEvent) => void): void {
    this.handlers.get(subject)?.delete(handler)
  }

  published(): CloudEvent[] {
    return [...this._published]
  }
}
