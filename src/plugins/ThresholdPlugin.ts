import { randomUUID } from 'crypto'
import { BasePlugin } from './BasePlugin.js'
import type { PluginDependencies } from '../core/interfaces/IPlugin.js'
import type { CloudEvent } from '../core/types/CloudEvent.js'

export class ThresholdPlugin extends BasePlugin {
  readonly name       = 'threshold-plugin'
  readonly version    = '1.0.0'
  readonly subscribes = ['sensor.value.recorded']

  constructor(deps: PluginDependencies, private readonly thresholdConfig: { threshold: number }) {
    super(deps)
  }

  protected async handle(event: CloudEvent): Promise<void> {
    const data = event.data as { value: number }
    if (data.value > this.thresholdConfig.threshold) {
      await this.publish({
        type:          'alarm.threshold.exceeded@v1',
        subject:       event.subject,
        correlationid: event.id,
        data: {
          value:     data.value,
          threshold: this.thresholdConfig.threshold,
          sensor:    event.subject
        }
      })
      await this.business.append('alarm', {
        specversion: '1.0',
        id:          randomUUID(),
        type:        'alarm.threshold.exceeded@v1',
        source:      this.name,
        subject:     event.subject,
        time:        new Date().toISOString(),
        correlationid: event.id,
        data: { value: data.value, threshold: this.thresholdConfig.threshold }
      })
    }
  }
}
