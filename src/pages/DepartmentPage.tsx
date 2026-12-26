import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { LoadSample, Meter, Rules, SampleTag, Scroll, Select } from '../components/ui'
import { OUTCOMES } from '../data/sample'
import { analyse } from '../engine/analyse'
import { readiness } from '../engine/plan'
import { skillName } from '../engine/taxonomy'
import { useHref, useStore } from '../state/store'

const BANDS: [string, number, number][] = [['0 to 39', 0, 39], ['40 to 69', 40, 69], ['70 to 100', 70, 100]]

export default function DepartmentPage() {
  const { ws } = useStore()
  const href = useHref()
  const [programmeId, setProgrammeId] = useState(ws.programmeId)
  const [jobId, setJobId] = useState(ws.jobs[0]?.id ?? '')
  const programme = ws.programmes.find((p) => p.id === programmeId) ?? ws.programmes[0]
  const job = ws.jobs.find((j) => j.id === jobId) ?? ws.jobs[0]
  const data = useMemo(() => {
    if (!programme) return null
    const matches = ws.matches.filter((m) => m.id.startsWith(`${programme.id}|`))
    const jobs = ws.jobs.map((j) => ({ job: j, a: analyse(programme, j, matches) }))
    const gaps = new Map<string, { missing: number; introduced: number; asked: number }>()
    for (const { a } of jobs) for (const r of a.rows) {
      const g = gaps.get(r.skillId) ?? { missing: 0, introduced: 0, asked: 0 }
      g.asked++
      if (r.status === 'Missing') g.missing++
      if (r.status === 'Introduced') g.introduced++
      gaps.set(r.skillId, g)
    }
    const top = [...gaps].filter(([, g]) => g.missing + g.introduced > 0).sort((x, y) => y[1].missing - x[1].missing || y[1].introduced - x[1].introduced || y[1].asked - x[1].asked).slice(0, 6)
    return { jobs, top }
  }, [programme, ws.jobs, ws.matches])
  if (!programme || !job || !data) return <LoadSample />
  const students = ws.students.filter((s) => s.programmeId === programme.id)
  const scores = students.map((s) => readiness(s, job).score.value).filter((v) => v !== null)
  const average = scores.length ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : null
  const ranked = data.jobs.filter((x) => x.a.score.value !== null).sort((x, y) => x.a.score.value! - y.a.score.value!)
  const outcomes = OUTCOMES[programme.id]
  return (
    <div className="space-y-5" data-testid="department">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1>Department overview</h1><p className="mt-1 text-sm text-slate-600">Where {programme.name} meets employer needs, and where to look first. <SampleTag /></p></div>
        <div className="w-full sm:w-72"><Select label="Programme" value={programme.id} onChange={setProgrammeId} options={ws.programmes.map((p) => [p.id, p.name])} /></div>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2>Alignment by job <Rules ids={['R5']} /></h2>
          <ul className="mt-3 space-y-3" data-testid="job-scores">{data.jobs.map(({ job: j, a }) => (
            <li key={j.id} className="text-sm"><div className="mb-1 flex justify-between gap-3"><span>{j.title}</span><span className="font-semibold tabular-nums">{a.score.value ?? 'No score'}</span></div>{a.score.value !== null && <Meter value={a.score.value} label={j.title} />}</li>))}</ul>
          <p className="mt-3 text-sm text-slate-600">Counts only the {ws.jobs.length} jobs loaded in this app. It is not a view of the labour market.</p>
        </section>
        <section className="card">
          <h2>Most common gaps</h2>
          <Scroll label="Most common gaps"><table className="tbl mt-2"><thead><tr><th>Skill</th><th>Jobs asking</th><th>In the curriculum</th></tr></thead>
            <tbody data-testid="common-gaps">{data.top.map(([id, g]) => <tr key={id}><td className="font-medium">{skillName(id)}</td><td className="tabular-nums">{g.asked} of {ws.jobs.length}</td><td>{g.missing ? 'Missing' : 'Introduced only'} <Rules ids={[g.missing ? 'R3' : 'R2']} /></td></tr>)}</tbody></table></Scroll>
        </section>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card">
          <div className="flex flex-wrap items-end justify-between gap-3"><h2>Sample student readiness <Rules ids={['R10']} /></h2><div className="w-full sm:w-60"><Select label="Target job" value={job.id} onChange={setJobId} options={ws.jobs.map((j) => [j.id, j.title])} /></div></div>
          {average === null ? <p className="mt-3 text-sm text-slate-600">No students in this programme, or no recognised skills in this job.</p> : <>
            <p className="mt-3 text-sm">Average <strong className="tabular-nums">{average}</strong> of 100 across {scores.length} fictional students, self-reported.</p>
            <ul className="mt-3 space-y-2 text-sm">{BANDS.map(([label, lo, hi]) => { const n = scores.filter((v) => v >= lo && v <= hi).length; return <li key={label} className="grid grid-cols-[5rem_1fr_5.5rem] items-center gap-2"><span className="tabular-nums">{label}</span><Meter value={Math.round((n / scores.length) * 100)} label={`Share of students between ${label}`} /><span className="tabular-nums">{n} {n === 1 ? 'student' : 'students'}</span></li> })}</ul>
          </>}
          <p className="mt-3 text-sm text-slate-600">Shown as a group. CurricuLens never ranks students for employers.</p>
        </section>
        <section className="card">
          <h2>Next steps for the committee</h2>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">
            {ranked[0] && <li>Start with <strong>{ranked[0].job.title}</strong>, the lowest alignment at {ranked[0].a.score.value}.</li>}
            {data.top[0] && <li>Discuss <strong>{data.top.slice(0, 3).map(([id]) => skillName(id)).join(', ')}</strong>, the gaps that most jobs share.</li>}
            <li>Check for outcomes that teach a missing skill in other words, using the AI match in the <Link className="link" to={href('/app/')}>workspace</Link>.</li>
            <li>Test an outcome change in the simulator and copy the note for the departmental committee.</li>
            <li>Follow your university's policy: department committee, then faculty committee or Academic Council, then review after teaching.</li>
          </ol>
        </section>
      </div>
      {outcomes && <section className="card">
        <h2>Graduate outcomes <SampleTag /></h2>
        <p className="mt-1 text-sm text-slate-600">Fictional numbers that show how a department could place outcomes beside alignment. They are not used in any score.</p>
        <Scroll label="Sample graduate outcomes"><table className="tbl mt-2 min-w-[32rem]"><thead><tr><th>Cohort</th><th>Graduates</th><th>Software role</th><th>Other work or study</th><th>Still searching</th></tr></thead>
          <tbody>{outcomes.map((o) => <tr key={o.cohort} className="tabular-nums"><td>{o.cohort}</td><td>{o.graduates}</td><td>{o.software}</td><td>{o.other}</td><td>{o.searching}</td></tr>)}</tbody></table></Scroll>
      </section>}
    </div>
  )
}
