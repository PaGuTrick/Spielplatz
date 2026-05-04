import type { CloudEvent } from '../types/CloudEvent.js'

export interface ITransport {
  publish(event: CloudEvent): Promise<void>
  subscribe(subject: string, handler: (event: CloudEvent) => void): void
  unsubscribe(subject: string, handler: (event: CloudEvent) => void): void
}
