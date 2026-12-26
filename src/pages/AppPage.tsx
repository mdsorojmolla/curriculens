import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { MatchPanel } from '../components/Matches'
import { TracePanel } from '../components/Trace'
import { LoadSample, SampleTag, Select } from '../components/ui'
import { JOBS, PROGRAMMES } from '../data/sample'
import { analyse } from '../engine/analyse'
import { useStore } from '../state/store'
import { useMatcher } from '../state/useMatcher'
import { Inputs, type Draft } from './app/Inputs'
import { ScoreCard } from './app/ScoreCard'
import { Simulator } from './app/Simulator'
import { CurriculumTable, EvidencePanel, JobTable, SkillTable } from './app/Tables'

type Tab = 'gaps' | 'curriculum' | 'job'
const GUIDE = ['Read the score, then open "How was this calculated?" to check it.', 'Select a skill to see the job sentence beside the course outcome.', 'Search for hidden matches and accept only those you agree with.', 'Try the suggested outcome changes and copy the note for your committee.']

function Guide() {
  const { demo } = useStore()
  const [open, setOpen] = useState(() => { if (demo) return false; try { return !localStorage.getItem('curriculens:guide') } catch { return true } })
  if (!open) return null
  const close = () => { setOpen(false); try { localStorage.setItem('curriculens:guide', 'dismissed') } catch { /* stays closed for this visit */ } }
  return (
    <section className="relative rounded-xl border border-teal-700 bg-teal-50 p-4 pr-12" aria-label="Quick guide">
      <h2 className="text-base">Four steps through the sample</h2>
      <ol className="mt-2 grid list-inside list-decimal gap-x-6 gap-y-1 text-sm text-slate-800 md:grid-cols-2">{GUIDE.map((g) => <li key={g}>{g}</li>)}</ol>
      <button className="absolute right-2 top-2 rounded-lg p-2 hover:bg-teal-100" aria-label="Dismiss guide" onClick={close}><X size={18} aria-hidden /></button>
    </section>
  )
}

export default function AppPage() {
  const { ws, demo, programme, job, analysis, update, log } = useStore()
  const [shown, setShown] = useState(demo !== 'f1' && demo !== 'f2')
  const [draft, setDraft] = useState<Draft>({ curriculum: programme?.text ?? '', job: demo === 'f2' ? '' : job?.text ?? '' })
  const [tab, setTab] = useState<Tab>(demo === 'f1' ? 'curriculum' : demo === 'f2' ? 'job' : 'gaps')
  const [selected, setSelected] = useState<string | null>(null)
  const [inputsOpen, setInputsOpen] = useState(!shown)
  const matcher = useMatcher()
  const panel = useRef<HTMLDivElement>(null)
  const results = useRef<HTMLDivElement>(null)

  // Keep the text boxes in step when the programme, the job or an approved change replaces the source.
  const synced = useRef({ p: programme?.text, j: job?.text, pid: programme?.id, jid: job?.id })
  useEffect(() => {
    const s = synced.current
    if (s.p !== programme?.text || s.pid !== programme?.id) setDraft((d) => ({ ...d, curriculum: programme?.text ?? '' }))
    if (s.j !== job?.text || s.jid !== job?.id) setDraft((d) => ({ ...d, job: job?.text ?? '' }))
    synced.current = { p: programme?.text, j: job?.text, pid: programme?.id, jid: job?.id }
  }, [programme, job])

  // Open the part of the page that a demo link is about.
  useEffect(() => {
    const id = demo === 'f5' ? 'simulator' : demo === 'f6' ? 'ai-match' : demo === 'f4' ? 'skills' : null
    if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
  }, [demo])

  if (!programme || !analysis) return <LoadSample />

  const run = () => {
    const jobNow = job ?? { id: 'pasted', institutionId: '', employer: 'Pasted text', title: 'Pasted job', text: '' }
    const next = analyse({ id: programme.id, text: draft.curriculum }, { ...jobNow, text: draft.job }, ws.matches.filter((m) => m.id.startsWith(`${programme.id}|`)))
    update((w) => ({
      ...w,
      programmes: w.programmes.map((p) => (p.id === programme.id ? { ...p, text: draft.curriculum } : p)),
      jobs: job ? w.jobs.map((j) => (j.id === job.id ? { ...j, text: draft.job } : j)) : [{ ...jobNow, text: draft.job }],
      jobId: jobNow.id,
    }))
    log('Texts analysed', 'Rules R1 to R8', `${next.curriculum.clos.length} outcomes, job text of ${draft.job.length} characters`, `${next.rows.length} job skills, score ${next.score.value ?? 'none (R8)'}`)
    for (const r of next.rejected) log('Output rejected by check', r.agent, 'Type guard and source check', r.reason)
    setShown(true)
    setSelected(null)
    requestAnimationFrame(() => results.current?.scrollIntoView({ block: 'start' }))
  }
  const choose = (id: string) => {
    setSelected(id)
    if (window.matchMedia('(max-width: 1023px)').matches) requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'nearest' }))
  }
  const isSample = PROGRAMMES.some((p) => p.text === programme.text) && (!job || JOBS.some((j) => j.text === job.text))
  const row = analysis.rows.find((r) => r.skillId === selected) ?? null
  const tabs: [Tab, string][] = [['gaps', 'Skill gaps'], ['curriculum', 'Curriculum evidence'], ['job', 'Job requirements']]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1>Curriculum and job alignment</h1><p className="mt-1 text-sm text-slate-600">Which employer skills the curriculum covers, with the sentence that proves it. {isSample && <SampleTag />}</p></div>
        <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-2">
          <Select label="Programme" value={programme.id} options={ws.programmes.map((p) => [p.id, p.name])} onChange={(programmeId) => { update((w) => ({ ...w, programmeId, changes: [] })); setSelected(null) }} />
          <Select label="Job" value={job?.id ?? ''} options={ws.jobs.length ? ws.jobs.map((j) => [j.id, j.title]) : [['', 'No job yet']]} onChange={(jobId) => { update((w) => ({ ...w, jobId, changes: [] })); setSelected(null) }} />
        </div>
      </div>
      <Guide />
      <details className="card" open={inputsOpen} onToggle={(e) => setInputsOpen(e.currentTarget.open)}>
        <summary className="cursor-pointer font-semibold text-slate-900">Edit or paste the curriculum and job text</summary>
        <div className="mt-3"><Inputs draft={draft} setDraft={setDraft} onAnalyse={run} sampleJob={JOBS[0].text} /></div>
      </details>
      <div ref={results} className="scroll-mt-20 space-y-5">
        {!shown ? <p className="text-sm text-slate-600">Results appear here after you click Analyse.</p> : (
          <>
            <ScoreCard a={analysis} />
            <div id="skills" className="grid scroll-mt-20 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <section className="card min-w-0">
                <div role="tablist" aria-label="Results" className="mb-4 flex flex-wrap gap-1 border-b border-slate-200">
                  {tabs.map(([t, label]) => <button key={t} role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls="results-panel" className={`-mb-px border-b-2 px-2 py-2 text-sm sm:px-3 font-medium ${tab === t ? 'border-teal-700 text-teal-900' : 'border-transparent text-slate-600 hover:text-slate-900'}`} onClick={() => setTab(t)}>{label}</button>)}
                </div>
                <div id="results-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
                  {tab === 'gaps' ? (analysis.rows.length ? <SkillTable a={analysis} selected={selected} onSelect={choose} /> : <p className="text-sm text-slate-600">No job skills to compare yet.</p>) : tab === 'curriculum' ? <CurriculumTable a={analysis} /> : <JobTable a={analysis} />}
                </div>
              </section>
              <div ref={panel} className="scroll-mt-20 lg:sticky lg:top-20" aria-live="polite"><EvidencePanel a={analysis} row={row} /></div>
            </div>
            {analysis.rows.length > 0 && <div className="scroll-mt-20"><MatchPanel a={analysis} matcher={matcher} /></div>}
            {analysis.rows.length > 0 && <Simulator key={`${programme.id}|${job?.id}`} a={analysis} />}
            <TracePanel rejected={[...analysis.rejected, ...(matcher.result?.rejected ?? [])]} steps={[
              analysis.trace[0],
              matcher.result?.trace ?? { agent: 'Agent B, Semantic Matcher', engine: 'AI model all-MiniLM-L6-v2, in this browser', note: 'Not run yet. It runs only when you click "Find hidden matches".' },
              analysis.trace[1],
              { agent: 'Agent D, Plan Writer', engine: 'Templates (no AI model)', note: 'Runs on the student page, for one student and one job.' },
            ]} />
            <p className="text-sm text-slate-600">Limits: English software-role texts only, a small taxonomy, and sample jobs that do not represent the market. An outcome in a syllabus does not prove that students learned it.</p>
          </>
        )}
      </div>
    </div>
  )
}
