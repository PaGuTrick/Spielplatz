import type { CloudEvent } from '../types/CloudEvent.js'

export class EventRouter {
  private handlers = new Map<string, Set<(event: CloudEvent) => void>>()

  route(subject: string, handler: (event: CloudEvent) => void): void {
    if (!this.handlers.has(subject)) {
      this.handlers.set(subject, new Set())
    }
    this.handlers.get(subject)!.add(handler)
  }

  dispatch(event: CloudEvent): void {
    const subject = event.subject ?? event.type
    const handlers = this.handlers.get(subject) ?? new Set()
    const wildcards = this.handlers.get('*') ?? new Set()
    for (const h of [...handlers, ...wildcards]) {
      h(event)
    }
  }
}
