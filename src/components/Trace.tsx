import type { Trace } from '../engine/analyse'
import type { Rejection } from '../engine/guards'

/** "How this result was made": each worker's engine, counts and time. */
export function TracePanel({ steps, rejected }: { steps: (Trace | { agent: string; engine: string; note: string })[]; rejected: Rejection[] }) {
  return (
    <details className="card">
      <summary className="cursor-pointer font-semibold text-slate-900">How this result was made</summary>
      <p className="mt-2 text-sm text-slate-600">Four workers run in order. Only Agent B uses a machine-learning model. The others are rules, a calculation and templates.</p>
      <ol className="mt-3 space-y-2">
        {steps.map((s) => (
          <li key={s.agent} className="rounded-lg border border-slate-200 p-3 text-sm">
            <p className="font-medium text-slate-900">{s.agent}</p>
            <p className="text-slate-700">Engine: {s.engine}</p>
            {'note' in s ? <p className="text-slate-600">{s.note}</p> : <p className="text-slate-600">In: {s.input}. Out: {s.output}. Time: {s.ms < 1 ? 'under 1' : Math.round(s.ms)} ms.</p>}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-slate-700">Output checks rejected {rejected.length} {rejected.length === 1 ? 'record' : 'records'}.{rejected.map((r, i) => <span key={i} className="block">{r.agent}: {r.reason}</span>)}</p>
    </details>
  )
}
