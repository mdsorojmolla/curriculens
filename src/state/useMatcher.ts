import { useState } from 'react'
import { missingSkills, type Trace } from '../engine/analyse'
import type { Rejection } from '../engine/guards'
import { FALLBACK_NOTE, findMatches, getEmbedder, MODEL, THRESHOLD, type Nearest } from '../engine/semantic'
import { skillName } from '../engine/taxonomy'
import type { Match } from '../engine/types'
import { SESSION_ID, useStore } from './store'

export interface RunResult { key: string; none: Nearest[]; rejected: Rejection[]; skipped: number; trace: Trace; suggested: number }

/** Runs Agent B on demand and records human decisions. */
export function useMatcher() {
  const { analysis, programme, ws, update, log, role } = useStore()
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [progress, setProgress] = useState<{ percent: number | null; label: string }>({ percent: null, label: '' })
  const [error, setError] = useState('')
  const [result, setResult] = useState<RunResult | null>(null)

  // A result belongs to the texts it was run on; it is hidden once they change.
  const key = `${programme?.id}|${programme?.text}|${analysis?.job?.id}|${analysis?.job?.text}`

  const run = async () => {
    if (!analysis || !programme) return
    const missing = missingSkills(analysis)
    const clos = analysis.curriculum.clos
    setState('loading'); setError(''); setResult(null)
    setProgress({ percent: null, label: 'Starting' })
    try {
      const embed = await getEmbedder((percent, label) => setProgress({ percent, label }))
      setProgress({ percent: null, label: 'Comparing skills with course outcomes' })
      const mine = ws.matches.filter((m) => m.id.startsWith(`${programme.id}|`))
      const r = await findMatches(embed, missing, clos, mine)
      const fresh = r.suggestions.map((s): Match => ({
        id: `${programme.id}|${s.skillId}|${s.cloId}|${SESSION_ID}`, skillId: s.skillId, cloId: s.cloId, cloText: clos.find((c) => c.id === s.cloId)!.text,
        similarity: s.similarity, status: 'suggested', sessionId: SESSION_ID, decidedBy: null, decidedAt: null,
      }))
      update((w) => ({ ...w, matches: [...w.matches.filter((m) => m.status !== 'suggested' || !m.id.startsWith(`${programme.id}|`)).filter((m) => !fresh.some((f) => f.id === m.id)), ...fresh] }))
      if (!missing.length) log('Hidden matches searched', `AI model ${MODEL}`, '0 missing skills', 'Nothing to search for')
      for (const f of fresh) log('AI match suggested', `AI model ${MODEL}`, `${skillName(f.skillId)} against ${clos.length} outcomes`, `${f.cloId}, similarity ${f.similarity.toFixed(2)}, waiting for a person`)
      for (const n of r.none) log('No supporting outcome found', `AI model ${MODEL}`, skillName(n.skillId), `Closest ${n.cloId}, similarity ${n.similarity.toFixed(2)}, below ${THRESHOLD}`)
      for (const x of r.rejected) log('Output rejected by check', x.agent, 'Type guard and source check', x.reason)
      setResult({
        key, none: r.none, rejected: r.rejected, skipped: r.skippedEarlierRejections, suggested: fresh.length,
        trace: { agent: 'Agent B, Semantic Matcher', engine: `AI model ${MODEL}, in this browser`, input: `${missing.length} missing skills, ${clos.length} outcomes`, output: `${fresh.length} suggestions, ${r.none.length} without support`, ms: r.ms },
      })
      setState('done')
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e)
      setError(reason.slice(0, 300))
      setState('error')
      log('Fallback to rule-based results', 'Rules', 'AI model could not be used', `${FALLBACK_NOTE}. ${reason.slice(0, 160)}`)
    }
  }

  const decide = (m: Match, status: 'accepted' | 'rejected') => {
    log(status === 'accepted' ? 'AI match accepted' : 'AI match rejected', 'Human decision, rule R6', `${skillName(m.skillId)} and ${m.cloId}, similarity ${m.similarity.toFixed(2)}`, status === 'accepted' ? 'Counts as Introduced while the outcome text is unchanged' : 'Not suggested again unless the outcome text changes')
    update((w) => ({ ...w, matches: w.matches.map((x) => (x.id === m.id ? { ...x, status, decidedBy: role, decidedAt: new Date().toISOString() } : x)) }))
  }
  const withdraw = (m: Match) => {
    log('AI match decision withdrawn', 'Human decision, rule R6', `${skillName(m.skillId)} and ${m.cloId}`, 'The decision no longer applies')
    update((w) => ({ ...w, matches: w.matches.filter((x) => x.id !== m.id) }))
  }
  return { state, progress, error, result: result?.key === key ? result : null, run, decide, withdraw }
}
