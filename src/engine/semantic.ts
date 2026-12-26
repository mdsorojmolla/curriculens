import { checkSuggestions, type Rejection } from './guards'
import { norm } from './extract'
import { skillById, skillPrompt } from './taxonomy'
import type { CLO, Match, Suggestion } from './types'

export const MODEL = 'Xenova/all-MiniLM-L6-v2'
export const THRESHOLD = 0.45
export const TIMEOUT_MS = 90_000
export const DOWNLOAD_NOTE = 'Downloads about 30 MB from Hugging Face and jsDelivr'
export const FALLBACK_NOTE = 'AI model unavailable, rule-based results are valid'

export type Embed = (texts: string[]) => Promise<number[][]>
export type Progress = (percent: number | null, label: string) => void

let ready: Promise<Embed> | null = null
export const modelLoaded = () => ready !== null

async function load(onProgress: Progress): Promise<Embed> {
  onProgress(null, 'Loading the AI library')
  const { pipeline, env } = await import('@huggingface/transformers')
  env.allowLocalModels = false
  const files = new Map<string, { loaded: number; total: number }>()
  const extractor = await pipeline('feature-extraction', MODEL, {
    dtype: 'q8',
    progress_callback: (p) => {
      if (p.status !== 'progress') return
      files.set(p.file, { loaded: p.loaded, total: p.total })
      const all = [...files.values()]
      const total = all.reduce((s, f) => s + f.total, 0)
      onProgress(total ? Math.min(100, Math.round((all.reduce((s, f) => s + f.loaded, 0) / total) * 100)) : null, 'Downloading the AI model')
    },
  })
  return async (texts) => (await extractor(texts, { pooling: 'mean', normalize: true })).tolist() as number[][]
}

/** Loads the model once per page session, only when a person asks for it. Rejects after 90 seconds. */
export async function getEmbedder(onProgress: Progress): Promise<Embed> {
  ready ??= load(onProgress)
  const attempt = ready
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      attempt,
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('The model did not load within 90 seconds')), TIMEOUT_MS) }),
    ])
  } catch (e) {
    attempt.catch(() => undefined)
    ready = null
    throw e
  } finally {
    clearTimeout(timer)
  }
}

const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0)

export interface Nearest { skillId: string; cloId: string; similarity: number }

/** For each skill, every CLO ranked by cosine similarity (vectors are normalised, so dot product is cosine). */
export async function rank(embed: Embed, skillIds: string[], clos: { id: string; text: string }[]): Promise<Map<string, Nearest[]>> {
  if (!skillIds.length || !clos.length) return new Map()
  const vectors = await embed([...skillIds.map((id) => skillPrompt(skillById(id)!)), ...clos.map((c) => c.text)])
  const cloVectors = vectors.slice(skillIds.length)
  return new Map(skillIds.map((skillId, i) => [
    skillId,
    clos.map((c, j) => ({ skillId, cloId: c.id, similarity: dot(vectors[i], cloVectors[j]) })).sort((a, b) => b.similarity - a.similarity),
  ]))
}

export interface SemanticResult { suggestions: Suggestion[]; none: Nearest[]; rejected: Rejection[]; skippedEarlierRejections: number; ms: number }

/** Agent B. Read-only: it returns suggestions and cannot change evidence or scores. */
export async function findMatches(embed: Embed, missing: string[], clos: CLO[], decided: Match[]): Promise<SemanticResult> {
  const t0 = performance.now()
  const ranked = await rank(embed, missing, clos)
  const text = new Map(clos.map((c) => [c.id, norm(c.text)]))
  const wasRejected = (n: Nearest) => decided.some((m) => m.status === 'rejected' && m.skillId === n.skillId && norm(m.cloText) === text.get(n.cloId))
  const candidates: Suggestion[] = []
  const none: Nearest[] = []
  let skipped = 0
  for (const list of ranked.values()) {
    const open = list.filter((n) => !wasRejected(n))
    if (list.some((n) => n.similarity >= THRESHOLD && wasRejected(n))) skipped++
    const best = open[0]
    if (!best) continue
    if (best.similarity >= THRESHOLD) candidates.push(best)
    else none.push(best)
  }
  const { ok, rejected } = checkSuggestions(candidates, clos, missing, THRESHOLD)
  return { suggestions: ok, none, rejected, skippedEarlierRejections: skipped, ms: performance.now() - t0 }
}
