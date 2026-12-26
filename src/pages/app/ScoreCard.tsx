import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import type { Analysis } from '../../engine/analyse'
import { languageNote } from '../../engine/extract'
import { skillName } from '../../engine/taxonomy'
import { Meter, Notice, Rules, Scroll, StatusBadge } from '../../components/ui'

export function ScoreCard({ a }: { a: Analysis }) {
  const [open, setOpen] = useState(false)
  const count = (s: string) => a.rows.filter((r) => r.status === s).length
  if (a.score.value === null) {
    const note = a.job ? languageNote(a.job.text) : null
    return (
      <section className="card" aria-label="Alignment score">
        <h2>No recognised skills <Rules ids={['R8']} /></h2>
        <p className="mt-1 text-sm text-slate-700">{note ?? (a.job?.text.trim() ? 'The job text names no skill in the software-role taxonomy, so there is no score. Unrecognised items are listed under "Job requirements".' : 'The job text is empty. Paste a job description or use the sample job, then click Analyse.')}</p>
      </section>
    )
  }
  const curriculumNote = languageNote(a.curriculum.clos.map((c) => c.text).join(' '))
  const assumed = a.rows.filter((r) => r.assumed).length
  return (
    <section className="card" aria-label="Alignment score">
      <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
        <div>
          <p className="text-sm font-medium text-slate-700">Alignment score <Rules ids={['R5']} /></p>
          <p className="mt-1 text-5xl font-semibold tabular-nums text-slate-900" data-testid="score">{a.score.value}<span className="text-xl font-normal text-slate-600"> / 100</span></p>
        </div>
        <div className="min-w-0 space-y-3">
          <Meter value={a.score.value} label="Alignment score" />
          <p className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {(['Practised', 'Introduced', 'Missing'] as const).map((s) => <span key={s} className="inline-flex items-center gap-2"><span className="font-semibold tabular-nums">{count(s)}</span><StatusBadge status={s} /></span>)}
            <span className="text-slate-600">of {a.rows.length} skills in this job</span>
          </p>
        </div>
      </div>
      {curriculumNote && <div className="mt-3"><Notice tone="warn">Curriculum: {curriculumNote}</Notice></div>}
      {!curriculumNote && !a.cloEvidence.length && <div className="mt-3"><Notice tone="warn">No recognised skills in the curriculum text, so every job skill counts as Missing. <Rules ids={['R8', 'R3']} /></Notice></div>}
      {assumed > 0 && <div className="mt-3"><Notice>{assumed} {assumed === 1 ? 'skill has' : 'skills have'} no heading or wording that says required or preferred. {assumed === 1 ? 'It is' : 'They are'} treated as required. <Rules ids={['R4']} /></Notice></div>}
      <button className="btn mt-4" aria-expanded={open} onClick={() => setOpen(!open)}>How was this calculated?<ChevronDown size={16} aria-hidden className={open ? 'rotate-180' : ''} /></button>
      {open && (
        <div className="mt-4" data-testid="calculation">
          <p className="text-sm text-slate-700">Each skill earns weight x depth. Required weighs 2 and preferred weighs 1. Practised is 1, Introduced is 0.5 and Missing is 0.</p>
          <Scroll label="Score calculation"><table className="tbl mt-2 min-w-[34rem]">
            <thead><tr><th>Skill</th><th>Weight</th><th>Depth</th><th>Weight x depth</th><th>Rules</th></tr></thead>
            <tbody>{a.rows.map((r) => <tr key={r.skillId}><td>{skillName(r.skillId)}</td><td className="tabular-nums">{r.weight} {r.weight === 2 ? 'required' : 'preferred'}{r.assumed ? ' (assumed)' : ''}</td><td className="tabular-nums">{r.depth} {r.status}</td><td className="tabular-nums">{r.weight * r.depth}</td><td><Rules ids={r.ruleIds} /></td></tr>)}</tbody>
            <tfoot><tr className="font-semibold"><td>Total</td><td className="tabular-nums">{a.score.possible}</td><td /><td className="tabular-nums">{a.score.earned}</td><td><Rules ids={['R5']} /></td></tr></tfoot>
          </table></Scroll>
          <p className="mt-3 font-medium tabular-nums text-slate-900">{a.score.earned} / {a.score.possible} x 100 = {a.score.value}</p>
        </div>
      )}
    </section>
  )
}
