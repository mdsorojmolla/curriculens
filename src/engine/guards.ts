import { skillById } from './taxonomy'
import type { CLO, Evidence, Job, PlanWeek, Row, Suggestion } from './types'

export interface Rejection { agent: string; reason: string }
const obj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null
const str = (x: unknown): x is string => typeof x === 'string'
const isDepth = (x: unknown) => x === 0 || x === 0.5 || x === 1

export const isEvidence = (x: unknown): x is Evidence =>
  obj(x) && str(x.id) && str(x.skillId) && str(x.sourceId) && str(x.sentence) && x.sentence.length > 0 && str(x.matched) &&
  (x.verb === null || str(x.verb)) && (x.depth === null || isDepth(x.depth)) && (x.weight === null || x.weight === 1 || x.weight === 2) &&
  typeof x.assumed === 'boolean' && str(x.ruleId)

export const isSuggestion = (x: unknown): x is Suggestion =>
  obj(x) && str(x.skillId) && str(x.cloId) && typeof x.similarity === 'number' && Number.isFinite(x.similarity) && x.similarity >= -1.0001 && x.similarity <= 1.0001

export const isRow = (x: unknown): x is Row =>
  obj(x) && str(x.skillId) && (x.weight === 1 || x.weight === 2) && isDepth(x.depth) && str(x.reason) && Array.isArray(x.ruleIds) &&
  ['Missing', 'Introduced', 'Practised'].includes(x.status as string)

export const isPlanWeek = (x: unknown): x is PlanWeek =>
  obj(x) && typeof x.week === 'number' && x.week >= 1 && x.week <= 4 && str(x.skillId) && str(x.task) && str(x.project) && str(x.evidence)

const split = <T>(agent: string, xs: unknown[], guard: (x: unknown) => x is T, why: (x: T) => string | null) => {
  const ok: T[] = []
  const rejected: Rejection[] = []
  for (const x of xs) {
    if (!guard(x)) { rejected.push({ agent, reason: 'Wrong shape or value out of range' }); continue }
    const reason = why(x)
    if (reason) rejected.push({ agent, reason })
    else ok.push(x)
  }
  return { ok, rejected }
}

/** Each quote must exist in its source, each ID must exist, each number must be in range. */
export function checkEvidence(xs: unknown[], clos: CLO[], job: Job | null) {
  const cloText = new Map(clos.map((c) => [c.id, c.text]))
  return split('Agent A', xs, isEvidence, (e) => {
    if (!skillById(e.skillId)) return `Unknown skill ID ${e.skillId}`
    const source = cloText.get(e.sourceId) ?? (job?.id === e.sourceId ? job.text : undefined)
    if (source === undefined) return `Unknown source ID ${e.sourceId}`
    if (!source.includes(e.sentence)) return `Quoted sentence not found in ${e.sourceId}`
    if (!e.sentence.includes(e.matched)) return `Matched words not found in the sentence from ${e.sourceId}`
    return null
  })
}
export const checkSuggestions = (xs: unknown[], clos: CLO[], missing: string[], min: number) =>
  split('Agent B', xs, isSuggestion, (s) =>
    !clos.some((c) => c.id === s.cloId) ? `Unknown CLO ID ${s.cloId}`
      : !missing.includes(s.skillId) ? `Skill ${s.skillId} is not marked Missing`
        : s.similarity < min ? `Similarity ${s.similarity.toFixed(2)} is below ${min}` : null)
export const checkRows = (xs: unknown[]) =>
  split('Agent C', xs, isRow, (r) => (!skillById(r.skillId) ? `Unknown skill ID ${r.skillId}` : r.reason.split(/\s+/).length >= 30 ? 'Reason is 30 words or longer' : null))
export const checkPlan = (xs: unknown[]) => split('Agent D', xs, isPlanWeek, (w) => (!skillById(w.skillId) ? `Unknown skill ID ${w.skillId}` : null))
