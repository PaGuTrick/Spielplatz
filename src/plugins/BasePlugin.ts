import { randomUUID } from 'crypto'
import type { IPlugin, PluginDependencies, PluginConfig } from '../core/interfaces/IPlugin.js'
import type { ITransport } from '../core/interfaces/ITransport.js'
import type { IEventStore } from '../core/interfaces/IEventStore.js'
import type { CloudEvent } from '../core/types/CloudEvent.js'

export type PluginState = 'CREATED' | 'STARTING' | 'RUNNING' | 'DEGRADED' | 'STOPPING' | 'STOPPED' | 'ERROR'

export abstract class BasePlugin implements IPlugin {
  abstract readonly name:       string
  abstract readonly version:    string
  abstract readonly subscribes: string[]

  protected transport: ITransport
  protected business:  IEventStore
  protected infra:     IEventStore
  protected traceLevel: 'trace' | 'info' | 'warn' | 'error'
  protected startMode:  'auto' | 'manual'
  private   _state: PluginState = 'CREATED'

  constructor(deps: PluginDependencies, config: PluginConfig = {}) {
    this.transport  = deps.transport
    this.business   = deps.businessStore
    this.infra      = deps.infraStore
    this.traceLevel = config.traceLevel ?? 'info'
    this.startMode  = config.startMode  ?? 'auto'
  }

  get state(): PluginState { return this._state }

  async onStart(): Promise<void> {
    this._state = 'STARTING'
    await this.infraAppend('plugin.started@v1', {})
    // subscribe to all subjects
    for (const subject of this.subscribes) {
      this.transport.subscribe(subject, (e) => { void this.onEvent(e) })
    }
    this._state = 'RUNNING'
  }

  async onStop(): Promise<void> {
    this._state = 'STOPPING'
    await this.infraAppend('plugin.stopped@v1', {})
    this._state = 'STOPPED'
  }

  async onEvent(event: CloudEvent): Promise<void> {
    if (this.traceLevel === 'trace') {
      await this.infraAppend('plugin.received@v1', { plugin: this.name, eventType: event.type, correlationid: event.id })
    }
    try {
      await this.handle(event)
      if (this.traceLevel === 'trace') {
        await this.infraAppend('plugin.processed@v1', { plugin: this.name, correlationid: event.id })
      }
    } catch (error: unknown) {
      const err = error as Error
      await this.infraAppend('plugin.error@v1', {
        plugin: this.name,
        error:  err.message,
        stack:  err.stack,
        correlationid: event.id
      })
    }
  }

  protected async publish(partial: Partial<CloudEvent>): Promise<void> {
    const event: CloudEvent = {
      specversion: '1.0',
      id:          randomUUID(),
      source:      this.name,
      time:        new Date().toISOString(),
      ...partial,
      type:        partial.type!,
    }
    await this.transport.publish(event)
  }

  protected abstract handle(event: CloudEvent): Promise<void>

  private async infraAppend(type: string, data: Record<string, unknown>): Promise<void> {
    await this.infra.append('plugin.trace', {
      specversion: '1.0',
      id:          randomUUID(),
      type,
      source:      this.name,
      time:        new Date().toISOString(),
      data
    })
  }
}
