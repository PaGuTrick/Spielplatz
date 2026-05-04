export interface IEventPipeline {
  start(): Promise<void>
  stop():  Promise<void>
}
