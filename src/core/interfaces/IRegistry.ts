export interface StreamDefinition {
  subject:      string
  eventTypes:   string[]
  commandTypes?: string[]
  subscribes?:  string[]
  stream?:      string
  meta?:        Record<string, unknown>
}

export interface IRegistry {
  register(stream: StreamDefinition): Promise<void>
  unregister(subject: string): Promise<void>
  list(): Promise<StreamDefinition[]>
}
