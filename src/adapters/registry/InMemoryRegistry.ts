import type { IRegistry, StreamDefinition } from '../../core/interfaces/IRegistry.js'

export class InMemoryRegistry implements IRegistry {
  private streams = new Map<string, StreamDefinition>()

  async register(stream: StreamDefinition): Promise<void> {
    this.streams.set(stream.subject, stream)
  }

  async unregister(subject: string): Promise<void> {
    this.streams.delete(subject)
  }

  async list(): Promise<StreamDefinition[]> {
    return [...this.streams.values()]
  }
}
