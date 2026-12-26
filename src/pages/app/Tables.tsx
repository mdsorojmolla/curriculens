import { ArrowDownUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Analysis } from '../../engine/analyse'
import { skillById, skillName } from '../../engine/taxonomy'
import type { Evidence, Row } from '../../engine/types'
import { Empty, Quote, Rules, Scroll, Select, StatusBadge } from '../../components/ui'

type SortKey = 'skill' | 'weight' | 'depth'

export function SkillTable({ a, selected, onSelect }: { a: Analysis; selected: string | null; onSelect: (id: string) => void }) {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [weight, setWeight] = useState('all')
  const [sort, setSort] = useState<{ key: SortKey; up: boolean }>({ key: 'depth', up: true })
  const rows = useMemo(() => {
    const val = (r: Row) => (sort.key === 'skill' ? skillName(r.skillId) : r[sort.key])
    const term = q.trim().toLowerCase()
    return a.rows
      .filter((r) => (status === 'all' || r.status === status) && (weight === 'all' || String(r.weight) === weight))
      .filter((r) => !term || `${skillName(r.skillId)} ${skillById(r.skillId)?.category} ${r.cloEvidence.map((e) => e.sentence).join(' ')}`.toLowerCase().includes(term))
      .sort((x, y) => { const p = val(x), s = val(y); return (p < s ? -1 : p > s ? 1 : y.weight - x.weight) * (sort.up || p === s ? 1 : -1) })
  }, [a.rows, q, status, weight, sort])
  const th = (k: SortKey, children: string) => (
    <th aria-sort={sort.key === k ? (sort.up ? 'ascending' : 'descending') : 'none'}><button className="inline-flex items-center gap-1 hover:text-teal-800" onClick={() => setSort({ key: k, up: sort.key === k ? !sort.up : true })}>{children}<ArrowDownUp size={13} aria-hidden /></button></th>
  )
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem_10rem]">
        <label><span className="label">Search skills</span><input className="input" type="search" value={q} placeholder="For example, testing" onChange={(e) => setQ(e.target.value)} /></label>
        <Select label="Status" value={status} onChange={setStatus} options={[['all', 'All'], ['Missing', 'Missing'], ['Introduced', 'Introduced'], ['Practised', 'Practised']]} />
        <Select label="Importance" value={weight} onChange={setWeight} options={[['all', 'All'], ['2', 'Required'], ['1', 'Preferred']]} />
      </div>
      {rows.length === 0 ? <div className="mt-3"><Empty title="No skills match these filters"><button className="btn" onClick={() => { setQ(''); setStatus('all'); setWeight('all') }}>Clear filters</button></Empty></div> : (
        <table className="tbl mt-3">
          <thead><tr>{th('skill', 'Skill')}{th('weight', 'Need')}{th('depth', 'Status')}<th className="hidden md:table-cell">Course evidence</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.skillId} className={selected === r.skillId ? 'bg-teal-50' : 'hover:bg-slate-50'}>
              <td><button className="link text-left" aria-pressed={selected === r.skillId} onClick={() => onSelect(r.skillId)}>{skillName(r.skillId)}</button></td>
              <td>{r.weight === 2 ? 'Required' : 'Preferred'}{r.assumed && <span className="block text-xs text-slate-600">assumed</span>}</td>
              <td><StatusBadge status={r.status} ai={!!r.viaMatch} /></td>
              <td className="hidden md:table-cell">{r.best ? <><span className="font-medium">{r.best.sourceId}</span> <span className="text-slate-600">{r.best.sentence}</span></> : r.viaMatch ? <><span className="font-medium">{r.viaMatch.cloId}</span> <span className="text-slate-600">by accepted AI match</span></> : <span className="text-slate-600">None found</span>}</td>
            </tr>))}</tbody>
        </table>
      )}
    </div>
  )
}

export function CurriculumTable({ a }: { a: Analysis }) {
  const silent = a.curriculum.clos.filter((c) => !a.cloEvidence.some((e) => e.sourceId === c.id))
  if (!a.curriculum.clos.length) return <Empty title="No course outcomes found">Add lines in the form CODE Title: outcome | outcome.</Empty>
  return (
    <div>
      <p className="text-sm text-slate-700">{a.curriculum.clos.length} outcomes in {a.curriculum.courses.length} courses gave {a.cloEvidence.length} evidence records. <Rules ids={['R1', 'R2']} /></p>
      {a.cloEvidence.length > 0 && <Scroll label="Curriculum evidence"><table className="tbl mt-2 min-w-[40rem]" data-testid="curriculum-evidence">
        <thead><tr><th>Skill</th><th>Outcome ID</th><th>CLO sentence</th><th>Bloom verb</th><th>Depth</th></tr></thead>
        <tbody>{a.cloEvidence.map((e) => <tr key={e.id}><td className="font-medium">{skillName(e.skillId)}</td><td className="whitespace-nowrap">{e.sourceId}</td><td><Quote e={e} /></td><td>{e.verb ?? 'None known'}</td><td className="whitespace-nowrap">{e.depth === 1 ? 'Practised (1)' : 'Introduced (0.5)'}</td></tr>)}</tbody>
      </table></Scroll>}
      {silent.length > 0 && <div className="mt-4"><h3 className="text-sm">Outcomes with no recognised skill</h3><ul className="mt-1 space-y-1 text-sm text-slate-700">{silent.slice(0, 30).map((c) => <li key={c.id} className="break-words"><span className="font-medium">{c.id}</span> {c.text}</li>)}</ul></div>}
    </div>
  )
}

export function JobTable({ a }: { a: Analysis }) {
  const group = (w: 1 | 2) => a.rows.filter((r) => r.weight === w)
  const block = (title: string, w: 1 | 2) => (
    <div className="min-w-0 rounded-lg border border-slate-200 p-3">
      <h3>{title} <span className="font-normal text-slate-600">weight {w}</span></h3>
      {group(w).length === 0 ? <p className="mt-2 text-sm text-slate-600">None found.</p> : <ul className="mt-2 space-y-3 text-sm">{group(w).map((r) => { const e: Evidence = r.jobEvidence.find((x) => x.weight === w) ?? r.jobEvidence[0]; return <li key={r.skillId}><span className="font-medium text-slate-900">{skillName(r.skillId)}</span>{r.assumed ? ' (assumed required)' : ''}<span className="block text-slate-600"><Quote e={e} /></span></li> })}</ul>}
    </div>
  )
  return (
    <div data-testid="job-evidence">
      <p className="text-sm text-slate-700">{a.rows.length} skills found{a.job ? ` in "${a.job.title}", ${a.job.employer}` : ''}. <Rules ids={['R4', 'R7']} /></p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">{block('Required', 2)}{block('Preferred', 1)}</div>
      {a.excluded.length > 0 && <div className="mt-4"><h3 className="text-sm">Named but not required <Rules ids={['R7']} /></h3><ul className="mt-1 space-y-1 text-sm">{a.excluded.map((e, i) => <li key={i}><span className="font-medium">{skillName(e.skillId)}</span>: <Quote e={e} /></li>)}</ul></div>}
      {a.notRecognised.length > 0 && <div className="mt-4"><h3 className="text-sm">Not recognised</h3><p className="text-sm text-slate-600">These items are outside the software-role taxonomy and do not affect the score.</p><ul className="mt-1 list-disc pl-5 text-sm">{a.notRecognised.map((t) => <li key={t} className="break-words">{t}</li>)}</ul></div>}
    </div>
  )
}

export function EvidencePanel({ a, row }: { a: Analysis; row: Row | null }) {
  if (!row) return <div className="card text-sm text-slate-600"><h2>Evidence</h2><p className="mt-2">Select a skill in the table to see the job sentence beside the course outcome.</p></div>
  const skill = skillById(row.skillId)
  return (
    <div className="card space-y-4" data-testid="evidence">
      <div><h2>{skill?.name}</h2><p className="text-sm text-slate-600 first-letter:uppercase">{skill?.description}</p></div>
      <p><StatusBadge status={row.status} ai={!!row.viaMatch} /></p>
      <div><h3 className="text-sm">What the job says</h3><ul className="mt-1 space-y-2 text-sm">{row.jobEvidence.map((e) => <li key={e.id} className="border-l-2 border-slate-300 pl-3"><Quote e={e} /><span className="block text-slate-600">{a.job?.employer}, {e.weight === 2 ? 'required, weight 2' : 'preferred, weight 1'}{e.assumed ? ', assumed' : ''} <Rules ids={['R4']} /></span></li>)}</ul></div>
      <div><h3 className="text-sm">What the curriculum says</h3>
        {row.cloEvidence.length ? <ul className="mt-1 space-y-2 text-sm">{row.cloEvidence.map((e) => <li key={e.id} className="border-l-2 border-teal-600 pl-3"><Quote e={e} /><span className="block text-slate-600">{e.sourceId}, Bloom verb: {e.verb ?? 'none known'} <Rules ids={['R1', 'R2']} /></span></li>)}</ul>
          : row.viaMatch ? <p className="mt-1 border-l-2 border-teal-600 pl-3 text-sm"><q>{row.viaMatch.cloText}</q><span className="block text-slate-600">{row.viaMatch.cloId}, AI similarity {row.viaMatch.similarity.toFixed(2)}, accepted by {row.viaMatch.decidedBy} <Rules ids={['R6']} /></span></p>
            : <p className="mt-1 text-sm text-slate-700">No course outcome names this skill. <Rules ids={['R3']} /></p>}
      </div>
      <div><h3 className="text-sm">Why it is {row.status}</h3><p className="mt-1 text-sm text-slate-700">{row.reason}{row.status === 'Introduced' && row.best?.verb ? ' That verb asks students to know about it, not to do it.' : ''}</p></div>
    </div>
  )
}
