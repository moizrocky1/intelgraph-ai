export type Mode = 'Verify' | 'Discover'
export type Verdict =
  | 'supported'
  | 'contradicted'
  | 'scope_mismatch'
  | 'superseded'
  | 'insufficient'
  | 'disputed'
  | 'finding'
  | 'inference'
export type Source = {
  id: string
  title: string
  url: string
  note: string
  origin: string
  date?: string
  locator?: string
}
export type Item = { claim: string; verdict: Verdict; why: string; ids: string[]; revision?: string }
export type RequestData = {
  mode: Mode
  text: string
  inputUrl?: string
  web: boolean
  model: boolean
  attachments: Source[]
}
export type Analysis = {
  items: Item[]
  sources: Source[]
  gaps: string[]
  engine: string
  warnings: string[]
}
export type RecordEntry = Analysis & {
  id: string
  title: string
  request: RequestData
  created: number
  folder: string
  star: boolean
  watch: boolean
  edits: Record<string, string>
  example?: boolean
  checked?: number
  change?: string
  previous?: Analysis
}
export const statuses: Record<Verdict, string> = {
  supported: 'Supported',
  contradicted: 'Contradicted',
  scope_mismatch: 'Misleading',
  superseded: 'Outdated',
  insufficient: 'Needs evidence',
  disputed: 'Disputed',
  finding: 'Finding',
  inference: 'Inference',
}
