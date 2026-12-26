import { Check, Plus, RotateCcw, Undo2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { JOBS, PROGRAMMES, SAMPLE_CHANGES } from '../../data/sample'
import type { Analysis } from '../../engine/analyse'
import { applyChange, changeType, simulate, suggestChanges } from '../../engine/simulate'
import { skillName } from '../../engine/taxonomy'
import type { Change } from '../../engine/types'
import { CopyButton, Meter, Notice, RoleNotice, Rules, Select } from '../../components/ui'
import { uid, useStore } from '../../state/store'

const describe = (c: Change) =>
  c.kind === 'add-outcome' ? `Add an outcome to ${c.courseCode}` : c.kind === 'edit-outcome' ? `Edit outcome ${c.cloId}` : c.kind === 'add-course' ? `Add course ${c.courseCode}` : `Remove course ${c.courseCode}`

export function Simulator({ a }: { a: Analysis }) {
  const { ws, update, log, can, programme, job, liveMatches } = useStore()
  const [saved, setSaved] = useState(false)
  const [kind, setKind] = useState<Change['kind']>('add-outcome')
  const [target, setTarget] = useState('')
  const [text, setText] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const sim = useMemo(() => simulate(programme!, job, liveMatches, ws.changes), [programme, job, liveMatches, ws.changes])
  const isSample = programme!.id === PROGRAMMES[0].id && programme!.text === PROGRAMMES[0].text && job?.id === JOBS[0].id && job.text === JOBS[0].text
  const suggested = isSample ? SAMPLE_CHANGES : suggestChanges(a)
  const allowed = can('approve')
  const before = a.score.value
  const after = sim.analysis.score.value
  const courses = sim.analysis.curriculum.courses
  const clos = sim.analysis.curriculum.clos

  const apply = (list: Change[]) => {
    setSaved(false)
    let changes = ws.changes
    for (const c of list) {
      changes = [...changes, c]
      const s = simulate(programme!, job, liveMatches, changes).steps.at(-1)!
      log('Curriculum change simulated', 'Rules R2, R5 and R9', `${describe(c)}: ${c.text || 'no text'}`, `Score ${s.before ?? 'none'} to ${s.after ?? 'none'}, ${s.type.toLowerCase()} change`)
    }
    const next = changes
    update((w) => ({ ...w, changes: next }))
  }
  const undo = (all: boolean) => {
    log(all ? 'All simulated changes undone' : 'Simulated change undone', 'Rule R5', all ? `${ws.changes.length} changes` : describe(ws.changes.at(-1)!), 'Simulation recalculated')
    update((w) => ({ ...w, changes: all ? [] : w.changes.slice(0, -1) }))
  }
  const approve = () => {
    const next = ws.changes.reduce((t, c) => applyChange(t, c, programme!.id), programme!.text)
    log('Curriculum change approved', 'Human decision', `${ws.changes.length} simulated changes in ${programme!.name}`, `Curriculum text updated, score ${before ?? 'none'} to ${after ?? 'none'}`)
    update((w) => ({ ...w, changes: [], programmes: w.programmes.map((p) => (p.id === programme!.id ? { ...p, text: next } : p)) }))
    setSaved(true)
  }
  const addCustom = () => {
    const value = text.trim()
    const course = kind === 'edit-outcome' ? '' : target || courses[0]?.code || ''
    if (kind !== 'remove-course' && !value) return setError('Write the outcome sentence first.')
    if (kind === 'add-course') {
      const c = code.trim().toUpperCase().replace(/[\s-]/g, '')
      if (!/^[A-Z]{2,6}\d{2,4}[A-Z]?$/.test(c)) return setError('Use a course code such as CSE450.')
      if (courses.some((x) => x.code === c)) return setError(`${c} already exists.`)
      apply([{ id: uid('C'), kind, courseCode: c, text: value }])
    } else if (kind === 'edit-outcome') {
      const clo = clos.find((c) => c.id === (target || clos[0]?.id))
      if (!clo) return setError('There is no outcome to edit.')
      apply([{ id: uid('C'), kind, courseCode: courses.find((c) => c.id === clo.courseId)!.code, cloId: clo.id, text: value }])
    } else {
      if (!course) return setError('There is no course to change.')
      apply([{ id: uid('C'), kind, courseCode: course, text: kind === 'remove-course' ? '' : value }])
    }
    setError(''); setText(''); setCode(''); setTarget('')
  }

  const note = [
    'Curriculum change note (draft for committee review)',
    `Programme: ${programme!.name}. Job compared: ${job?.title ?? 'none'}, ${job?.employer ?? ''}.`,
    `Alignment score: ${before ?? 'none'} now, ${after ?? 'none'} with the changes below (rule R5).`,
    ...sim.steps.map((s, i) => `${i + 1}. ${describe(s.change)}${s.change.text ? `: "${s.change.text}"` : ''}. ${s.type} change (R9). Score ${s.before ?? 'none'} to ${s.after ?? 'none'}. ${s.changed.join('; ') || 'No skill changed status'}.`),
    `Still missing: ${sim.analysis.rows.filter((r) => r.status === 'Missing').map((r) => skillName(r.skillId)).join(', ') || 'none'}.`,
    'Sample or pasted job text does not represent the whole market. The university\'s own policy decides approval.',
  ].join('\n')

  return (
    <section className="card scroll-mt-20" aria-labelledby="sim-title" id="simulator">
      <h2 id="sim-title">Curriculum change simulator</h2>
      <p className="mt-1 text-sm text-slate-600">Test a change before you take it to committee. The saved curriculum stays as it is until you approve.</p>
      <div className="mt-3"><RoleNotice need="approve" to="apply or approve changes" /></div>
      <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_1fr]">
        <div className="min-w-0">
          <h3>Suggested outcome changes</h3>
          {suggested.length === 0 ? <p className="mt-2 text-sm text-slate-600">No gaps are left to suggest changes for.</p> : (
            <>
              <ul className="mt-2 space-y-2">{suggested.map((c) => {
                const done = ws.changes.some((x) => x.id === c.id)
                return <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm sm:flex-nowrap">
                  <span className="min-w-0 flex-1"><span className="block text-slate-600">{describe(c)} <Rules ids={['R9']} /></span><q className="font-medium text-slate-900">{c.text}</q></span>
                  <button className="btn" disabled={done || !allowed} aria-label={`${done ? 'Applied' : 'Apply'}: ${c.text}`} onClick={() => apply([c])}>{done ? <><Check size={15} aria-hidden />Applied</> : 'Apply'}</button>
                </li>
              })}</ul>
              <button className="btn-primary mt-3" disabled={!allowed || suggested.every((c) => ws.changes.some((x) => x.id === c.id))} onClick={() => apply(suggested.filter((c) => !ws.changes.some((x) => x.id === c.id)))}>Apply all {suggested.length}</button>
            </>
          )}
          <details className="mt-4 rounded-lg border border-slate-200 p-3">
            <summary className="cursor-pointer text-sm font-medium">Try your own change</summary>
            <div className="mt-3 space-y-3">
              <Select label="Change" value={kind} disabled={!allowed} onChange={(v) => { setKind(v as Change['kind']); setTarget(''); setError('') }} options={[['add-outcome', 'Add an outcome to a course'], ['edit-outcome', 'Edit one outcome'], ['add-course', 'Add a course'], ['remove-course', 'Remove a course']]} />
              {kind === 'add-course' ? <label className="block"><span className="label">New course code</span><input className="input" value={code} disabled={!allowed} placeholder="CSE450" maxLength={12} onChange={(e) => setCode(e.target.value)} /></label>
                : kind === 'edit-outcome' ? <Select label="Outcome" value={target || clos[0]?.id || ''} disabled={!allowed} onChange={setTarget} options={clos.map((c) => [c.id, `${c.id}: ${c.text.slice(0, 60)}`])} />
                  : <Select label="Course" value={target || courses[0]?.code || ''} disabled={!allowed} onChange={setTarget} options={courses.map((c) => [c.code, `${c.code} ${c.title}`])} />}
              {kind !== 'remove-course' && <label className="block"><span className="label">Outcome sentence</span><input className="input" value={text} disabled={!allowed} maxLength={400} placeholder="Design and test a REST API" onChange={(e) => setText(e.target.value)} /></label>}
              {error && <Notice tone="warn">{error}</Notice>}
              <button className="btn" disabled={!allowed} onClick={addCustom}><Plus size={15} aria-hidden />Simulate this change</button>
            </div>
          </details>
        </div>
        <div className="min-w-0 rounded-lg bg-slate-50 p-4" aria-live="polite" data-testid="simulation">
          <p className="text-sm font-medium text-slate-700">Simulated score <Rules ids={['R5']} /></p>
          <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900" data-testid="sim-score">{before ?? 'none'} to {after ?? 'none'}</p>
          <div className="mt-2">{after !== null && <Meter value={after} label="Simulated score" />}</div>
          {sim.steps.length === 0 ? <p className="mt-3 text-sm text-slate-600">{saved ? 'Approved. The curriculum text now includes the changes, and the score above has been recalculated.' : 'No changes applied yet.'}</p> : (
            <>
              <ol className="mt-3 space-y-3 text-sm">{sim.steps.map((s) => (
                <li key={s.change.id} className="border-l-2 border-teal-600 pl-3">
                  <span className="font-medium text-slate-900">{describe(s.change)}: score {s.before ?? 'none'} to {s.after ?? 'none'}</span>
                  <span className="block text-slate-700">{s.changed.join('; ') || 'No skill changed status'}</span>
                  <span className="block text-slate-600">Change type: {s.type} <Rules ids={['R9']} /></span>
                </li>))}</ol>
              <p className="mt-3 text-sm text-slate-700">Overall: {ws.changes.some((c) => changeType(c) === 'Major') ? 'Major, because a course is added or removed' : 'Minor, because only outcomes inside existing courses change'}. The university's own policy decides approval.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn" disabled={!allowed} onClick={() => undo(false)}><Undo2 size={15} aria-hidden />Undo</button>
                <button className="btn" disabled={!allowed} onClick={() => undo(true)}><RotateCcw size={15} aria-hidden />Undo all</button>
                <CopyButton text={note} label="Copy committee note" />
                <button className="btn-primary" disabled={!allowed} onClick={approve}>Approve into curriculum</button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
