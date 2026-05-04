import { describe, it, expect } from 'vitest'
import { InMemoryTransport }    from '../src/adapters/transport/InMemoryTransport.js'
import { SqliteEventStore }     from '../src/adapters/eventstore/SqliteEventStore.js'
import { ThresholdPlugin }      from '../src/plugins/ThresholdPlugin.js'

describe('ThresholdPlugin Integration', () => {
  it('stores alarm in business store', async () => {
    const transport = new InMemoryTransport()
    const business  = new SqliteEventStore(':memory:')
    const infra     = new SqliteEventStore(':memory:')
    const plugin    = new ThresholdPlugin(
      { transport, businessStore: business, infraStore: infra },
      { threshold: 25.0 }
    )
    await plugin.onStart()

    await transport.publish({
      specversion: '1.0', id: 'int-1', type: 'sensor.value.recorded',
      source: 'sensor.1', subject: 'sensor.1', time: new Date().toISOString(),
      data: { value: 30.0 }
    })

    await new Promise(r => setTimeout(r, 10))

    const events: unknown[] = []
    for await (const e of business.read('alarm', 0)) {
      events.push(e)
    }
    expect(events.length).toBeGreaterThan(0)
  })
})
