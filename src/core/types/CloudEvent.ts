export interface CloudEvent {
  specversion: string
  id:          string
  type:        string
  source:      string
  subject?:    string
  time?:       string
  correlationid?: string
  replay?:     boolean
  datacontenttype?: string
  data?:       unknown
}
