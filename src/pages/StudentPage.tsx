import { useMemo, useState } from 'react'
import { TracePanel } from '../components/Trace'
import { LoadSample, Meter, Notice, RoleNotice, Rules, SampleTag, Scroll, Select } from '../components/ui'
import { analyse } from '../engine/analyse'
import { readiness, writePlan } from '../engine/plan'
import { skillName } from '../engine/taxonomy'
import type { Depth } from '../engine/types'
import { useStore } from '../state/store'

const LEVEL: Record<string, string> = { '0': 'Not yet (0)', '0.5': 'Some practice (0.5)', '1': 'Confident (1)' }

export default function StudentPage() {
  const { ws, update, log, can } = useStore()
  const [studentId, setStudentId] = useState(ws.students[0]?.id ?? '')
  const [jobId, setJobId] = useState(ws.jobs[0]?.id ?? '')
  const student = ws.students.find((s) => s.id === studentId) ?? ws.students[0]
  const job = ws.jobs.find((j) => j.id === jobId) ?? ws.jobs[0]
  const programme = ws.programmes.find((p) => p.id === student?.programmeId)
  const view = useMemo(() => {
    if (!student || !job) return null
    const t0 = performance.now()
    const r = readiness(student, job)
    const t1 = performance.now()
    const plan = writePlan(r)
    const t2 = performance.now()
    return { r, plan, course: programme ? analyse(programme, job) : null, tC: t1 - t0, tD: t2 - t1 }
  }, [student, job, programme])
  if (!student || !job || !view) return <LoadSample />
  const { r, plan, course } = view
  const covered = (id: string) => course?.rows.find((x) => x.skillId === id)?.status ?? 'Missing'

  const rate = (skillId: string, value: Depth) => {
    log('Self-rating changed', 'Rule R10', `${student.alias}, ${skillName(skillId)}`, LEVEL[String(value)])
    update((w) => ({ ...w, students: w.students.map((s) => (s.id === student.id ? { ...s, ratings: { ...s.ratings, [skillId]: value } } : s)) }))
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1>What should I learn next?</h1><p className="mt-1 text-sm text-slate-600">The same job skills, seen from one student's side. {student.id.startsWith('student-') && <SampleTag />}</p></div>
        <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-2">
          <Select label="Sample student" value={student.id} onChange={setStudentId} options={ws.students.map((s) => [s.id, s.alias])} />
          <Select label="Target job" value={job.id} onChange={setJobId} options={ws.jobs.map((j) => [j.id, j.title])} />
        </div>
      </div>
      {r.score.value === null ? <Notice tone="warn">No recognised skills in this job text, so there is no readiness figure. <Rules ids={['R8']} /></Notice> : (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="card">
              <h2>Self-reported readiness <Rules ids={['R10']} /></h2>
              <p className="mt-2 text-4xl font-semibold tabular-nums text-slate-900" data-testid="readiness">{r.score.value}<span className="text-lg font-normal text-slate-600"> / 100</span></p>
              <div className="mt-2"><Meter value={r.score.value} label="Self-reported readiness" /></div>
              <p className="mt-3 text-sm text-slate-700">{r.score.earned} of {r.score.possible} weighted points, from the student's own ratings. It describes confidence today and does not predict hiring.</p>
            </section>
            <section className="card">
              <h2>Top gaps</h2>
              {r.gaps.length === 0 ? <p className="mt-2 text-sm">No gaps: every skill in this job is rated Confident.</p> : <ol className="mt-2 space-y-2 text-sm" data-testid="gaps">{r.gaps.slice(0, 4).map((g) => (
                <li key={g.skillId} className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-slate-100 pb-2">
                  <span className="font-medium text-slate-900">{skillName(g.skillId)}</span>
                  <span className="text-slate-600">{g.weight === 2 ? 'Required' : 'Preferred'}, rated {g.depth}. In your courses: {covered(g.skillId)}</span>
                </li>))}</ol>}
            </section>
          </div>
          <section className="card">
            <h2>Four-week plan</h2>
            <p className="mt-1 text-sm text-slate-600">Written from templates, highest weight first, at most four skills. It is a starting point to discuss with a teacher.</p>
            {plan.weeks.length === 0 ? <p className="mt-3 text-sm">There is nothing to plan because no gaps are left.</p> : (
              <ol className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4" data-testid="plan">{plan.weeks.map((w) => (
                <li key={w.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <p className="text-slate-600">Week {w.week}</p>
                  <h3>{w.skill}</h3>
                  <p className="mt-2">{w.task}</p>
                  <p className="mt-2"><span className="font-medium">Project:</span> {w.project}</p>
                  <p className="mt-2 text-slate-700"><span className="font-medium">Evidence:</span> {w.evidence}</p>
                </li>))}</ol>
            )}
          </section>
          <section className="card">
            <h2>Ratings for this job</h2>
            <div className="mt-2"><RoleNotice need="rate" to="change ratings" /></div>
            <Scroll label="Self-ratings"><table className="tbl mt-3 min-w-[30rem]">
              <thead><tr><th>Skill</th><th>Importance</th><th>In your courses</th><th>Your rating</th></tr></thead>
              <tbody>{r.items.map((i) => (
                <tr key={i.skillId}><td className="font-medium">{skillName(i.skillId)}</td><td>{i.weight === 2 ? 'Required' : 'Preferred'}</td><td>{covered(i.skillId)}</td>
                  <td><select aria-label={`Rating for ${skillName(i.skillId)}`} className="input max-w-48" disabled={!can('rate')} value={String(i.depth)} onChange={(e) => rate(i.skillId, Number(e.target.value) as Depth)}>{Object.entries(LEVEL).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></td></tr>))}</tbody>
            </table></Scroll>
          </section>
        </>
      )}
      <TracePanel rejected={plan.rejected} steps={[
        { agent: 'Agent A, Evidence Extractor', engine: 'Rules (no AI model)', input: '1 job', output: `${r.items.length} skills`, ms: course?.trace[0].ms ?? 0 },
        { agent: 'Agent B, Semantic Matcher', engine: 'AI model all-MiniLM-L6-v2, in this browser', note: 'Not used on this page.' },
        { agent: 'Agent C, Gap Analyst', engine: 'Calculation (no AI model)', input: `${r.items.length} skills and self-ratings`, output: `${r.gaps.length} gaps, readiness ${r.score.value ?? 'none'}`, ms: view.tC },
        { agent: 'Agent D, Plan Writer', engine: 'Templates (no AI model)', input: `${Math.min(4, r.gaps.length)} gaps`, output: `${plan.weeks.length} weeks`, ms: view.tD },
      ]} />
    </div>
  )
}
