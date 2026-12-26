import { Check, RefreshCw, Sparkles, X } from 'lucide-react'
import type { Analysis } from '../engine/analyse'
import { isLapsed } from '../engine/analyse'
import { DOWNLOAD_NOTE, FALLBACK_NOTE, MODEL, THRESHOLD } from '../engine/semantic'
import { skillName } from '../engine/taxonomy'
import type { Match } from '../engine/types'
import { SESSION_ID, useStore } from '../state/store'
import type { useMatcher } from '../state/useMatcher'
import { Notice, RoleNotice, Rules } from './ui'

export function MatchList({ matches, a, onDecide, onWithdraw }: { matches: Match[]; a: Analysis; onDecide: (m: Match, s: 'accepted' | 'rejected') => void; onWithdraw: (m: Match) => void }) {
  const { can } = useStore()
  return (
    <ul className="space-y-3">{matches.map((m) => {
      const course = a.curriculum.courses.find((c) => m.cloId.startsWith(`${c.code}-`))
      const row = a.rows.find((r) => r.skillId === m.skillId)
      const lapsed = isLapsed(m, a.curriculum.clos)
      return (
        <li key={m.id} className="rounded-lg border border-slate-200 p-3 text-sm" data-testid={`match-${m.skillId}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3>{skillName(m.skillId)}</h3>
            <span className="tabular-nums text-slate-700">Similarity <strong>{m.similarity.toFixed(2)}</strong>, minimum {THRESHOLD}</span>
          </div>
          {row && <p className="mt-1 text-slate-600">Job asks for: <q>{row.jobEvidence[0].matched}</q></p>}
          <p className="mt-1 border-l-2 border-teal-600 pl-3"><q>{m.cloText}</q><span className="block text-slate-600">{m.cloId}{course ? `, ${course.title}` : ''}</span></p>
          {m.status === 'suggested' ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button className="btn-primary" disabled={!can('approve')} aria-label={`Accept ${skillName(m.skillId)}`} onClick={() => onDecide(m, 'accepted')}><Check size={15} aria-hidden />Accept</button>
              <button className="btn" disabled={!can('approve')} aria-label={`Reject ${skillName(m.skillId)}`} onClick={() => onDecide(m, 'rejected')}><X size={15} aria-hidden />Reject</button>
              <span className="text-slate-600">AI suggestion. It does not change the score yet. <Rules ids={['R6']} /></span>
            </div>
          ) : (
            <p className="mt-2 text-slate-700">
              <strong>{lapsed ? 'Lapsed' : m.status === 'accepted' ? 'Accepted' : 'Rejected'}</strong> by {m.decidedBy}{m.sessionId !== SESSION_ID ? ', from an earlier run' : ''}. {lapsed ? 'The outcome text changed, so this decision no longer counts.' : m.status === 'accepted' ? 'Counts as Introduced.' : 'It will not be suggested again unless the outcome text changes.'} <Rules ids={['R6']} />{' '}
              {can('approve') && <button className="link" onClick={() => onWithdraw(m)}>Withdraw decision</button>}
            </p>
          )}
        </li>
      )
    })}</ul>
  )
}

export function MatchPanel({ a, matcher }: { a: Analysis; matcher: ReturnType<typeof useMatcher> }) {
  const { ws, programme, can } = useStore()
  const { state, progress, error, result, run, decide, withdraw } = matcher
  // Undecided suggestions are shown only if the model produced them in this page session.
  const matches = ws.matches.filter((m) => m.id.startsWith(`${programme?.id}|`) && (m.status !== 'suggested' || m.sessionId === SESSION_ID))
  const missing = a.rows.filter((r) => r.status === 'Missing').length
  return (
    <section className="card scroll-mt-20" aria-labelledby="ai-title" id="ai-match">
      <h2 id="ai-title">Hidden matches, found by AI</h2>
      <p className="mt-1 text-sm text-slate-600">Some outcomes teach a skill in different words. An AI model compares each missing skill with every outcome by meaning. A person decides, and nothing changes the score before that.</p>
      <div className="mt-3 space-y-3">
        <RoleNotice need="approve" to="search for or decide on AI matches" />
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary" disabled={state === 'loading' || !can('approve') || !missing} onClick={run}><Sparkles size={16} aria-hidden />Find hidden matches</button>
          <span className="text-sm text-slate-600">{missing ? `${DOWNLOAD_NOTE}. Runs in this browser, no key needed.` : 'No missing skills to search for.'}</span>
        </div>
        {state === 'loading' && (
          <div role="status" className="rounded-lg border border-slate-200 p-3 text-sm">
            <p>{progress.label}{progress.percent !== null ? `, ${progress.percent}%` : ''}</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"><div className={`h-full rounded-full bg-teal-700 ${progress.percent === null ? 'w-1/3 animate-pulse' : ''}`} style={progress.percent === null ? undefined : { width: `${progress.percent}%` }} /></div>
          </div>
        )}
        {state === 'error' && <Notice tone="warn"><strong>{FALLBACK_NOTE}.</strong> <button className="btn ml-1" onClick={run}><RefreshCw size={15} aria-hidden />Retry</button><span className="mt-1 block break-words text-xs">Reason: {error}</span></Notice>}
        {matches.length > 0 && <MatchList matches={matches} a={a} onDecide={decide} onWithdraw={withdraw} />}
        {result && (
          <div className="text-sm" data-testid="ai-none">
            {result.suggested === 0 && <p className="font-medium">The model found no outcome at {THRESHOLD} or above.</p>}
            {result.none.length > 0 && <><h3 className="mt-1 text-sm">No supporting outcome found</h3><ul className="mt-1 space-y-1 text-slate-700">{result.none.map((n) => <li key={n.skillId}><span className="font-medium">{skillName(n.skillId)}</span>: closest is {n.cloId} at {n.similarity.toFixed(2)}, below {THRESHOLD}</li>)}</ul></>}
            {result.skipped > 0 && <p className="mt-1 text-slate-600">{result.skipped} earlier rejected {result.skipped === 1 ? 'suggestion was' : 'suggestions were'} not repeated.</p>}
            <p className="mt-2 text-slate-600">Model: {MODEL}. It can miss matches and suggest wrong ones.</p>
          </div>
        )}
      </div>
    </section>
  )
}
