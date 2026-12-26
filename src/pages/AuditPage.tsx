import { CheckCircle2, MinusCircle, Play, XCircle } from 'lucide-react'
import { useState } from 'react'
import testRun from '../content/test-results.json'
import { Empty, Notice, RoleNotice, SampleTag, Scroll } from '../components/ui'
import { CASES, OUTCOMES } from '../data/benchmark'
import { JOBS, PROGRAMMES } from '../data/sample'
import { VERIFICATION } from '../data/verification'
import { analyse } from '../engine/analyse'
import { DOWNLOAD_NOTE, FALLBACK_NOTE, getEmbedder, MODEL, rank, THRESHOLD } from '../engine/semantic'
import { skillName } from '../engine/taxonomy'
import { useStore } from '../state/store'

const when = (iso: string | number | null) => (iso ? new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'medium' }) : 'Not run')

function Result({ value }: { value: 'Pass' | 'Fail' | 'Not run' }) {
  const Icon = value === 'Pass' ? CheckCircle2 : value === 'Fail' ? XCircle : MinusCircle
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap font-medium ${value === 'Pass' ? 'text-teal-800' : value === 'Fail' ? 'text-red-800' : 'text-slate-600'}`}><Icon size={15} aria-hidden />{value}</span>
}

interface CaseResult { skillId: string; expected: string | null; actual: string | null; closest: string; similarity: number; pass: boolean }

function QualityCheck() {
  const { log } = useStore()
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [run, setRun] = useState<{ rows: CaseResult[]; ms: number } | null>(null)
  const start = async () => {
    setState('loading'); setRun(null); setProgress('Starting')
    try {
      const embed = await getEmbedder((p, l) => setProgress(p === null ? l : `${l}, ${p}%`))
      setProgress('Running 18 cases')
      const t0 = performance.now()
      const ranked = await rank(embed, CASES.map((c) => c.skillId), OUTCOMES)
      const rows = CASES.map((c): CaseResult => {
        const top = ranked.get(c.skillId)![0]
        const actual = top.similarity >= THRESHOLD ? top.cloId : null
        return { ...c, actual, closest: top.cloId, similarity: top.similarity, pass: actual === c.expected }
      })
      const ms = performance.now() - t0
      setRun({ rows, ms }); setState('done')
      log('AI quality check run', `AI model ${MODEL}`, `${rows.length} builder-defined cases`, `${rows.filter((r) => r.pass).length} passed, ${rows.filter((r) => !r.pass).length} failed`)
    } catch (e) {
      const reason = (e instanceof Error ? e.message : String(e)).slice(0, 300)
      setError(reason); setState('error')
      log('Fallback to rule-based results', 'Rules', 'AI quality check', `${FALLBACK_NOTE}. ${reason.slice(0, 160)}`)
    }
  }
  return (
    <section className="card" aria-labelledby="quality">
      <h2 id="quality">AI quality check</h2>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div>
          <p className="text-sm text-slate-700">Runs the semantic matcher now, in this browser, on 18 cases: 10 that should match a stated outcome and 8 that should match nothing.</p>
          <button className="btn-primary mt-3" disabled={state === 'loading'} onClick={start}><Play size={16} aria-hidden />{state === 'error' ? 'Retry AI quality check' : 'Run AI quality check'}</button>
          <p className="mt-2 text-sm text-slate-600">{DOWNLOAD_NOTE}.</p>
          {state === 'loading' && <p role="status" className="mt-2 text-sm">{progress}</p>}
          {state === 'error' && <div className="mt-2"><Notice tone="warn"><strong>{FALLBACK_NOTE}.</strong><span className="block break-words text-xs">Reason: {error}</span></Notice></div>}
        </div>
        <section className="rounded-lg border border-amber-500 bg-amber-50 p-3 text-sm text-amber-950" aria-labelledby="limits">
          <h3 id="limits" className="text-amber-950">Benchmark limitations</h3>
          <p className="mt-1">Independent benchmark results are not yet available. The live test below evaluates this model on a small, builder-defined test set. It does not establish real-world accuracy.</p>
          <p className="mt-2">The 0.45 threshold was chosen using these same cases. The model can miss matches and suggest wrong ones.</p>
        </section>
      </div>
      {run && <div className="mt-4" data-testid="quality-results">
        <p className="text-sm font-medium">This run: {run.rows.filter((r) => r.pass).length} of {run.rows.length} cases passed in {Math.round(run.ms)} ms, after the model loaded.</p>
        <Scroll label="Quality check results"><table className="tbl mt-2 min-w-[40rem]"><thead><tr><th>Skill</th><th>Expected</th><th>Actual</th><th>Similarity</th><th>Result</th></tr></thead>
          <tbody>{run.rows.map((r) => <tr key={r.skillId}><td className="font-medium">{skillName(r.skillId)}</td><td>{r.expected ?? 'No match'}</td><td>{r.actual ?? `No match (closest ${r.closest})`}</td><td className="tabular-nums">{r.similarity.toFixed(3)}</td><td><Result value={r.pass ? 'Pass' : 'Fail'} /></td></tr>)}</tbody></table></Scroll>
      </div>}
      <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium">See the 14 test outcomes</summary><ul className="mt-2 space-y-1">{OUTCOMES.map((o) => <li key={o.id}><span className="font-medium">{o.id}</span> {o.text}</li>)}</ul></details>
    </section>
  )
}

interface VitestJson { numTotalTests: number; numPassedTests: number; numFailedTests: number; startTime: number; success: boolean; testResults: { assertionResults: { fullName: string; status: string; duration?: number | null }[] }[] }

export default function AuditPage() {
  const { ws, log, can } = useStore()
  const tests = testRun as unknown as VitestJson
  const sample = () => {
    const a = analyse(PROGRAMMES[0], JOBS[0])
    log('Sample score calculated', 'Calculation, rule R5', `${PROGRAMMES[0].name} and ${JOBS[0].title}`, `Score ${a.score.value} from ${a.score.earned} of ${a.score.possible} points`)
  }
  const groups = [...new Set(VERIFICATION.checks.map((c) => c.group))]
  return (
    <div className="space-y-5">
      <div><h1>Audit and tests</h1><p className="mt-1 text-sm text-slate-600">What happened in this browser, how the AI performs on a live test, and what was checked before release.</p></div>
      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2>Event log</h2><button className="btn-primary" disabled={!can('act')} onClick={sample}><Play size={16} aria-hidden />Run a sample action</button></div>
        <div className="mt-2"><RoleNotice need="act" to="run actions" /></div>
        <p className="mt-2 text-sm text-slate-600">Kept in this browser only, newest first, up to 500 entries. A visitor can delete it, so it is not a tamper-proof record.</p>
        {ws.audit.length === 0 ? <div className="mt-3"><Empty title="No events yet">Click "Run a sample action", or analyse a text in the workspace.</Empty></div> : (
          <div className="mt-3 max-h-[32rem] overflow-auto" tabIndex={0} role="region" aria-label="Event log"><table className="tbl min-w-[52rem]" data-testid="audit-log"><thead><tr><th>Time</th><th>Role</th><th>Action</th><th>Rule or model</th><th>Input summary</th><th>Result</th></tr></thead>
            <tbody>{ws.audit.map((e) => <tr key={e.id}><td className="whitespace-nowrap tabular-nums">{when(e.time)}</td><td>{e.role}</td><td className="font-medium">{e.action}</td><td>{e.engine}</td><td className="break-words">{e.input}</td><td className="break-words">{e.result}</td></tr>)}</tbody></table></div>
        )}
      </section>
      <QualityCheck />
      <section className="card">
        <h2>Unit tests from this build</h2>
        <p className="mt-1 text-sm">{tests.numPassedTests} of {tests.numTotalTests} passed, {tests.numFailedTests} failed. Run {when(tests.startTime)}. This is the saved vitest output.</p>
        <details className="mt-2"><summary className="cursor-pointer text-sm font-medium">See every test</summary><ul className="mt-2 space-y-1 text-sm">{tests.testResults.flatMap((f) => f.assertionResults).map((t, i) => <li key={i} className="flex gap-3"><Result value={t.status === 'passed' ? 'Pass' : 'Fail'} /><span>{t.fullName}</span></li>)}</ul></details>
      </section>
      <section className="card">
        <h2>Browser checks</h2>
        {VERIFICATION.checks.length === 0 ? <p className="mt-1 text-sm">Not run yet for this version.</p> : <>
          <p className="mt-1 text-sm">{VERIFICATION.checks.filter((c) => c.result === 'Pass').length} passed, {VERIFICATION.checks.filter((c) => c.result === 'Fail').length} failed, {VERIFICATION.checks.filter((c) => c.result === 'Not run').length} not run. Started {when(VERIFICATION.startedAt)}.</p>
          <p className="mt-1 break-words text-sm text-slate-600">Address tested: {VERIFICATION.target}{VERIFICATION.environment ? ` (${VERIFICATION.environment})` : ''}</p>
          {groups.map((g) => <details key={g} className="mt-3 rounded-lg border border-slate-200 p-3"><summary className="cursor-pointer text-sm font-medium">{g} ({VERIFICATION.checks.filter((c) => c.group === g && c.result === 'Pass').length} of {VERIFICATION.checks.filter((c) => c.group === g).length} passed)</summary>
            <Scroll label={g}><table className="tbl mt-2 min-w-[38rem]"><thead><tr><th>Check</th><th>Result</th><th>Detail</th><th>Time</th></tr></thead><tbody>{VERIFICATION.checks.filter((c) => c.group === g).map((c, i) => <tr key={i}><td>{c.name}</td><td><Result value={c.result} /></td><td className="break-words">{c.detail}</td><td className="whitespace-nowrap tabular-nums">{when(c.time)}</td></tr>)}</tbody></table></Scroll></details>)}
        </>}
      </section>
      <p className="text-sm text-slate-600"><SampleTag /> The sample action uses the fictional CSE curriculum and backend job.</p>
    </div>
  )
}
