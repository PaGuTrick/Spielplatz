import type { IPlugin } from '../interfaces/IPlugin.js'
import type { ITransport } from '../interfaces/ITransport.js'

export class PluginRegistry {
  private plugins = new Map<string, IPlugin>()

  constructor(private transport: ITransport) {}

  register(plugin: IPlugin): void {
    this.plugins.set(plugin.name, plugin)
  }

  async startAll(): Promise<void> {
    for (const plugin of this.plugins.values()) {
      await plugin.onStart()
    }
  }

  async stopAll(): Promise<void> {
    for (const plugin of this.plugins.values()) {
      await plugin.onStop()
    }
  }
}
