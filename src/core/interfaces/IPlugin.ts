import type { CloudEvent } from '../types/CloudEvent.js'
import type { ITransport } from './ITransport.js'
import type { IEventStore } from './IEventStore.js'

export interface IPlugin {
  readonly name:       string
  readonly version:    string
  readonly subscribes: string[]
  onEvent(event: CloudEvent): Promise<void>
  onStart(): Promise<void>
  onStop():  Promise<void>
}

export interface PluginDependencies {
  transport:     ITransport
  businessStore: IEventStore
  infraStore:    IEventStore
}

export interface PluginConfig {
  traceLevel?: 'trace' | 'info' | 'warn' | 'error'
  startMode?:  'auto' | 'manual'
}
