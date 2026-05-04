import type { IEventPipeline } from '../interfaces/IEventPipeline.js'
import type { ITransport } from '../interfaces/ITransport.js'
import type { IEventStore } from '../interfaces/IEventStore.js'
import type { EventRouter } from './EventRouter.js'

export class EventPipeline implements IEventPipeline {
  private running = false

  constructor(
    private transport: ITransport,
    private store:     IEventStore,
    private router:    EventRouter
  ) {}

  async start(): Promise<void> {
    this.running = true
    // Start outbox polling
    this.pollOutbox()
  }

  async stop(): Promise<void> {
    this.running = false
  }

  private async pollOutbox(): Promise<void> {
    // Simplified: in InMemory mode, events flow directly through transport
    // Real outbox polling would be added for SSE/Postgres adapters
  }
}
