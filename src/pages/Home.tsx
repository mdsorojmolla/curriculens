import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Ext } from '../components/Doc'
import { Meter, SampleTag, StatusBadge } from '../components/ui'
import { MESSAGE, SOURCES } from '../data/facts'
import { JOBS, PROGRAMMES, SAMPLE_CHANGES } from '../data/sample'
import { analyse } from '../engine/analyse'
import { simulate } from '../engine/simulate'
import { skillName } from '../engine/taxonomy'

export default function Home() {
  const a = analyse(PROGRAMMES[0], JOBS[0])
  const after = simulate(PROGRAMMES[0], JOBS[0], [], SAMPLE_CHANGES).analysis.score.value
  const testing = a.rows.find((r) => r.skillId === 'testing')!
  return (
    <div className="space-y-14 py-4 sm:py-10">
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <h1 className="text-4xl sm:text-5xl">{MESSAGE}</h1>
          <p className="mt-5 max-w-prose text-lg text-slate-700">CurricuLens compares course outcomes with job descriptions, shows the exact sentences behind every result, and lets a department test a change before it goes to committee.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className="btn-primary px-5 py-3 text-base" to="/app/">Open the live demo<ArrowRight size={18} aria-hidden /></Link>
            <Link className="btn px-5 py-3 text-base" to="/features/">Check the ten features</Link>
          </div>
          <p className="mt-3 text-sm text-slate-600">No sign-up. A sample curriculum is already loaded.</p>
        </div>
        <div className="card shadow-sm">
          <div className="flex items-center justify-between gap-3"><p className="text-sm font-medium text-slate-700">Sample CSE curriculum, backend job</p><SampleTag /></div>
          <p className="mt-3 text-4xl font-semibold tabular-nums text-slate-900">{a.score.value}<span className="text-lg font-normal text-slate-600"> / 100 today</span></p>
          <div className="mt-2"><Meter value={a.score.value!} label="Sample alignment score" /></div>
          <p className="mt-2 text-sm text-slate-700">{after} after three outcome changes, tested in the simulator.</p>
          <div className="mt-5 border-t border-slate-200 pt-4 text-sm">
            <div className="flex items-center justify-between gap-2"><p className="font-semibold text-slate-900">{skillName('testing')}</p><StatusBadge status={testing.status} /></div>
            <p className="mt-2 border-l-2 border-slate-300 pl-3"><span className="text-slate-600">The job asks for</span> <q>{testing.jobEvidence[0].matched}</q></p>
            <p className="mt-2 border-l-2 border-teal-600 pl-3"><span className="text-slate-600">{testing.best!.sourceId} says</span> <q>{testing.best!.sentence}</q></p>
            <p className="mt-2 text-slate-700">{testing.reason}</p>
          </div>
        </div>
      </section>
      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl">The problem</h2>
          <p className="mt-3 text-slate-700">Course outcomes sit in syllabus files. Employer needs sit in job posts, written in different words. Comparing them by hand is slow, and a curriculum committee cannot easily check why a skill was called missing.</p>
        </div>
        <div>
          <h2 className="text-2xl">Why it matters in Bangladesh</h2>
          <p className="mt-3 text-slate-700">The Labour Force Survey 2023 counted 906,000 unemployed graduates, up from 799,000 in 2022. Many causes sit behind that number, and curriculum change alone will not fix it. Clear evidence is one part a department can act on.</p>
          <p className="mt-2 text-sm text-slate-600">Source: <Ext href={SOURCES.lfs.url}>{SOURCES.lfs.label}</Ext></p>
        </div>
      </section>
      <section>
        <h2 className="text-2xl">Two people, one set of evidence</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Link to="/demo-admin/" className="card block hover:border-teal-700"><h3>Head of department</h3><p className="mt-1 text-sm text-slate-700">See alignment for each job, the gaps most jobs share, and what to take to the committee.</p><p className="link mt-3 text-sm">Open the department view</p></Link>
          <Link to="/demo-user/" className="card block hover:border-teal-700"><h3>Final-year student</h3><p className="mt-1 text-sm text-slate-700">Rate your own skills against a target job and get a four-week plan with one project for each main gap.</p><p className="link mt-3 text-sm">Open the student view</p></Link>
        </div>
      </section>
    </div>
  )
}
