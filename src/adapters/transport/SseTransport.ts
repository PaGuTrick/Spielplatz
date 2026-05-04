import Fastify from 'fastify'
import cors from '@fastify/cors'
import type { ITransport } from '../../core/interfaces/ITransport.js'
import type { IEventStore } from '../../core/interfaces/IEventStore.js'
import type { CloudEvent } from '../../core/types/CloudEvent.js'

export class SseTransport implements ITransport {
  private handlers = new Map<string, Set<(event: CloudEvent) => void>>()
  private app = Fastify({ logger: false })
  private sseClients = new Map<string, Set<(data: string) => void>>()

  constructor(
    private readonly store: IEventStore,
    private readonly port: number = 3000
  ) {
    this.setupRoutes()
  }

  private setupRoutes(): void {
    void this.app.register(cors)

    // POST /events — ingest a CloudEvent
    this.app.post('/events', async (request, reply) => {
      const event = request.body as CloudEvent
      await this.publish(event)
      return reply.status(202).send({ ok: true })
    })

    // GET /stream/:subject — SSE stream
    this.app.get('/stream/:subject', async (request, reply) => {
      const { subject } = request.params as { subject: string }
      const lastEventId = request.headers['last-event-id']
      const fromId = lastEventId ? parseInt(lastEventId as string, 10) : 0

      reply.raw.writeHead(200, {
        'Content-Type':  'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection':    'keep-alive',
      })

      // Replay stored events
      for await (const stored of this.store.read(subject, fromId)) {
        const data = JSON.stringify(stored.event)
        reply.raw.write(`id: ${stored.id}\ndata: ${data}\n\n`)
      }

      // Register for live events
      const send = (data: string): void => {
        reply.raw.write(data)
      }

      if (!this.sseClients.has(subject)) {
        this.sseClients.set(subject, new Set())
      }
      this.sseClients.get(subject)!.add(send)

      request.raw.on('close', () => {
        this.sseClients.get(subject)?.delete(send)
      })

      await new Promise<void>((resolve) => {
        request.raw.on('close', resolve)
      })
    })
  }

  async start(): Promise<void> {
    await this.app.listen({ port: this.port, host: '0.0.0.0' })
  }

  async stop(): Promise<void> {
    await this.app.close()
  }

  async publish(event: CloudEvent): Promise<void> {
    const subject = event.subject ?? event.type

    // Notify SSE clients
    const clients = this.sseClients.get(subject)
    if (clients) {
      const data = `data: ${JSON.stringify(event)}\n\n`
      for (const send of clients) {
        send(data)
      }
    }

    // Call in-memory handlers
    const subjectHandlers = this.handlers.get(subject)
    if (subjectHandlers) {
      for (const handler of subjectHandlers) {
        handler(event)
      }
    }

    if (subject !== event.type) {
      const typeHandlers = this.handlers.get(event.type)
      if (typeHandlers) {
        for (const handler of typeHandlers) {
          handler(event)
        }
      }
    }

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
}
