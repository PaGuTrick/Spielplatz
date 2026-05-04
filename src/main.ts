import { randomUUID } from 'crypto'
import { InMemoryTransport }   from './adapters/transport/InMemoryTransport.js'
import { SqliteEventStore }    from './adapters/eventstore/SqliteEventStore.js'
import { InMemoryRegistry }    from './adapters/registry/InMemoryRegistry.js'
import { PluginRegistry }      from './core/engine/PluginRegistry.js'
import { ThresholdPlugin }     from './plugins/ThresholdPlugin.js'
import type { PluginDependencies } from './core/interfaces/IPlugin.js'

async function main(): Promise<void> {
  const businessStore = new SqliteEventStore('./business.db')
  const infraStore    = new SqliteEventStore('./infra.db')
  const transport     = new InMemoryTransport()

  // InMemoryRegistry is available for stream registration
  const _registry = new InMemoryRegistry()

  const deps: PluginDependencies = { transport, businessStore, infraStore }

  const plugins = new PluginRegistry(transport)
  plugins.register(new ThresholdPlugin(deps, { threshold: 25.0 }))

  await plugins.startAll()

  console.log('Event system running. Sending test event...')

  await transport.publish({
    specversion: '1.0',
    id:          randomUUID(),
    type:        'sensor.value.recorded',
    source:      'sensor.1',
    subject:     'sensor.1',
    time:        new Date().toISOString(),
    data:        { value: 26.5 }
  })

  console.log('Done.')
  await plugins.stopAll()
}

main().catch(console.error)
