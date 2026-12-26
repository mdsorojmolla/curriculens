import { AlertTriangle, CheckCircle2, ExternalLink, XCircle } from 'lucide-react'
import { CLAIMS } from '../data/claims'
import { statusOfClaim, VERIFICATION } from '../data/verification'

function Status({ id }: { id: string }) {
  const c = statusOfClaim(id)
  const label = c?.status ?? 'Not tested yet'
  const Icon = label === 'Working' ? CheckCircle2 : label === 'Not built' ? XCircle : AlertTriangle
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${label === 'Working' ? 'border-teal-700 bg-teal-50 text-teal-900' : label === 'Not built' ? 'border-red-600 bg-red-50 text-red-900' : 'border-amber-600 bg-amber-50 text-amber-900'}`}><Icon size={13} aria-hidden />{label}</span>
}

export default function Features() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1>Ten features you can check yourself</h1>
      <p className="mt-2 max-w-prose text-slate-700">Each link opens a fresh copy of the sample data, so the features work alone and in any order. Status comes from the last browser test{VERIFICATION.startedAt ? `, run ${new Date(VERIFICATION.startedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })} on the ${VERIFICATION.environment}` : ''}.</p>
      <ol className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {CLAIMS.map((c) => {
          const s = statusOfClaim(c.id)
          return (
            <li key={c.id} className="grid gap-3 p-4 sm:grid-cols-[1fr_auto] sm:p-5" id={c.id}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><h2 className="text-base">{c.id}. {c.title}</h2><Status id={c.id} /><span className="rounded border border-slate-300 px-1.5 text-xs text-slate-700">{c.type}</span></div>
                <p className="mt-2 text-sm"><span className="font-medium">Do:</span> {c.steps}</p>
                <p className="mt-1 text-sm"><span className="font-medium">You should see:</span> {c.expected}</p>
                {s && s.status !== 'Working' && <p className="mt-1 break-words text-sm text-amber-900">Last test: {s.detail}</p>}
              </div>
              <a className="btn self-start" href={`${import.meta.env.BASE_URL}${c.path.slice(1)}`} aria-label={`Open ${c.id}, ${c.title}`}>Open<ExternalLink size={15} aria-hidden /></a>
            </li>
          )
        })}
      </ol>
      <p className="mt-4 text-sm text-slate-600">Rule-based: fixed rules. Calculation: arithmetic on checked evidence. AI model: a language model that runs in your browser. Full test results are on the <a className="link" href={`${import.meta.env.BASE_URL}audit/`}>audit page</a>.</p>
    </div>
  )
}
