import { describe, it, expect } from 'vitest'
import { InMemoryTransport }    from '../src/adapters/transport/InMemoryTransport.js'
import { InMemoryEventStore }   from '../src/adapters/eventstore/InMemoryEventStore.js'
import { ThresholdPlugin }      from '../src/plugins/ThresholdPlugin.js'

describe('ThresholdPlugin', () => {
  it('publishes alarm when threshold exceeded', async () => {
    const transport = new InMemoryTransport()
    const store     = new InMemoryEventStore()
    const plugin    = new ThresholdPlugin(
      { transport, businessStore: store, infraStore: store },
      { threshold: 25.0 }
    )
    await plugin.onStart()

    await transport.publish({
      specversion: '1.0', id: 'test-1', type: 'sensor.value.recorded',
      source: 'sensor.1', subject: 'sensor.1', time: new Date().toISOString(),
      data: { value: 26.0 }
    })

    await new Promise(r => setTimeout(r, 10))
    const published = transport.published()
    expect(published.some(e => e.type === 'alarm.threshold.exceeded@v1')).toBe(true)
  })

  it('does not publish alarm when below threshold', async () => {
    const transport = new InMemoryTransport()
    const store     = new InMemoryEventStore()
    const plugin    = new ThresholdPlugin(
      { transport, businessStore: store, infraStore: store },
      { threshold: 25.0 }
    )
    await plugin.onStart()

    await transport.publish({
      specversion: '1.0', id: 'test-2', type: 'sensor.value.recorded',
      source: 'sensor.1', subject: 'sensor.1', time: new Date().toISOString(),
      data: { value: 20.0 }
    })

    await new Promise(r => setTimeout(r, 10))
    const published = transport.published()
    const alarms = published.filter(e => e.type === 'alarm.threshold.exceeded@v1')
    expect(alarms).toHaveLength(0)
  })
})
