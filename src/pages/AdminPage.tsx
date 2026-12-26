import { Download, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { MatchList } from '../components/Matches'
import { LoadSample, Notice, RoleNotice, SampleTag } from '../components/ui'
import { JOBS, PROGRAMMES } from '../data/sample'
import { MAX_CHARS } from '../engine/extract'
import { CATEGORIES, displayAlias, SKILLS } from '../engine/taxonomy'
import { SESSION_ID, uid, useStore } from '../state/store'
import { useMatcher } from '../state/useMatcher'

function AddForm({ kind, onAdd, disabled }: { kind: 'programme' | 'job'; onAdd: (name: string, employer: string, text: string) => void; disabled: boolean }) {
  const [name, setName] = useState('')
  const [employer, setEmployer] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  return (
    <details className="mt-3 rounded-lg border border-slate-200 p-3">
      <summary className="cursor-pointer text-sm font-medium">Add a {kind}</summary>
      <form className="mt-3 space-y-3" onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim() || !text.trim()) return setError(`Give the ${kind} a name and some text.`)
        onAdd(name.trim(), employer.trim(), text); setName(''); setEmployer(''); setText(''); setError('')
      }}>
        <label className="block"><span className="label">{kind === 'job' ? 'Job title' : 'Programme name'}</span><input className="input" value={name} maxLength={120} disabled={disabled} onChange={(e) => setName(e.target.value)} /></label>
        {kind === 'job' && <label className="block"><span className="label">Employer (optional)</span><input className="input" value={employer} maxLength={120} disabled={disabled} onChange={(e) => setEmployer(e.target.value)} /></label>}
        <label className="block"><span className="label">{kind === 'job' ? 'Job description' : 'Courses, one per line: CODE Title: outcome | outcome'}</span><textarea className="input min-h-28" value={text} maxLength={MAX_CHARS} disabled={disabled} onChange={(e) => setText(e.target.value)} /></label>
        {error && <Notice tone="warn">{error}</Notice>}
        <button className="btn" disabled={disabled}><Plus size={15} aria-hidden />Add {kind}</button>
      </form>
    </details>
  )
}

export default function AdminPage() {
  const { ws, update, log, can, demo, analysis, programme, loadSample, deleteAll } = useStore()
  const { decide, withdraw } = useMatcher()
  const [confirm, setConfirm] = useState<'delete' | 'reset' | null>(null)
  const [done, setDone] = useState('')
  const [q, setQ] = useState('')
  const locked = !can('manage')
  const isEmpty = !ws.programmes.length && !ws.jobs.length
  const matches = ws.matches.filter((m) => m.id.startsWith(`${programme?.id}|`) && (m.status !== 'suggested' || m.sessionId === SESSION_ID))

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), application: 'CurricuLens', workspace: { ...ws, matches: undefined, audit: undefined }, decisions: ws.matches, auditLog: ws.audit }, null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `curriculens-export-${new Date().toISOString().slice(0, 10)}.json`
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    log('Data exported', 'Browser download', `${ws.programmes.length} programmes, ${ws.jobs.length} jobs, ${ws.matches.length} decisions`, 'JSON file created')
    setDone('Export created. Check your downloads.')
  }
  const remove = (kind: 'programmes' | 'jobs', id: string, name: string) => {
    log(`${kind === 'jobs' ? 'Job' : 'Programme'} removed`, 'Human decision', name, 'Removed from this workspace')
    update((w) => ({ ...w, [kind]: (w[kind] as { id: string }[]).filter((x) => x.id !== id), changes: [] }))
  }
  const skills = SKILLS.filter((s) => `${s.name} ${s.aliases.join(' ')} ${s.category}`.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <div className="space-y-5">
      <div><h1>Administration</h1><p className="mt-1 text-sm text-slate-600">Manage programmes, jobs, AI decisions and your data. Everything here is stored in this browser only.</p></div>
      <RoleNotice need="manage" to="manage, export or delete data" />
      <section className="card">
        <h2>Your data</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn" disabled={locked || isEmpty} onClick={exportData}><Download size={16} aria-hidden />Export</button>
          <button className="btn" disabled={locked || isEmpty} onClick={() => setConfirm('reset')}><RotateCcw size={16} aria-hidden />Reset to sample</button>
          <button className="btn-danger" disabled={locked || isEmpty} onClick={() => setConfirm('delete')}><Trash2 size={16} aria-hidden />Delete my data</button>
        </div>
        {confirm && (
          <div className="mt-3" role="alertdialog" aria-label="Confirm"><Notice tone="warn">
            {confirm === 'delete' ? demo ? 'Delete everything in this temporary demo workspace? Your own saved workspace is not touched.' : 'Delete the workspace, decisions and audit log from this browser, and the downloaded AI model? This cannot be undone.' : 'Replace everything with the sample data? Your changes, decisions and audit log are removed.'}
            <span className="mt-2 flex flex-wrap gap-2">
              <button className="btn-danger" onClick={async () => { const c = confirm; setConfirm(null); if (c === 'delete') { await deleteAll(); setDone('Your data was deleted.') } else { loadSample(); setDone('The sample was loaded.') } }}>{confirm === 'delete' ? 'Yes, delete' : 'Yes, reset'}</button>
              <button className="btn" onClick={() => setConfirm(null)}>Cancel</button>
            </span>
          </Notice></div>
        )}
        {done && <div className="mt-3"><Notice tone="ok">{done}</Notice></div>}
        <p className="mt-3 text-sm text-slate-600">Export saves the workspace, decisions and audit log as one JSON file. Delete removes only what CurricuLens stored, and leaves one marker so the sample does not come back by itself.</p>
      </section>
      {isEmpty && <LoadSample />}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="card">
          <h2>Programmes ({ws.programmes.length})</h2>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">{ws.programmes.map((p) => <li key={p.id} className="flex items-center justify-between gap-3 py-2"><span className="min-w-0 break-words">{p.name} {PROGRAMMES.some((x) => x.id === p.id) && <SampleTag />}</span><button className="btn" disabled={locked} aria-label={`Remove ${p.name}`} onClick={() => remove('programmes', p.id, p.name)}><Trash2 size={15} aria-hidden /></button></li>)}</ul>
          <AddForm kind="programme" disabled={locked} onAdd={(name, _, text) => { const id = uid('P'); log('Programme added', 'Human decision', name, `${text.length} characters`); update((w) => ({ ...w, programmes: [...w.programmes, { id, institutionId: 'mine', name, text }] })) }} />
        </section>
        <section className="card">
          <h2>Jobs ({ws.jobs.length})</h2>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">{ws.jobs.map((j) => <li key={j.id} className="flex items-center justify-between gap-3 py-2"><span className="min-w-0 break-words">{j.title}<span className="text-slate-600">{j.employer ? `, ${j.employer}` : ''}</span> {JOBS.some((x) => x.id === j.id) && <SampleTag />}</span><button className="btn" disabled={locked} aria-label={`Remove ${j.title}`} onClick={() => remove('jobs', j.id, j.title)}><Trash2 size={15} aria-hidden /></button></li>)}</ul>
          <AddForm kind="job" disabled={locked} onAdd={(title, employer, text) => { const id = uid('J'); log('Job added', 'Human decision', title, `${text.length} characters`); update((w) => ({ ...w, jobs: [...w.jobs, { id, institutionId: 'mine', employer, title, text }] })) }} />
        </section>
      </div>
      <section className="card">
        <h2>AI match review</h2>
        <p className="mt-1 text-sm text-slate-600">Suggestions and decisions for {programme?.name ?? 'the selected programme'}. Run the search in the workspace first.</p>
        <div className="mt-3">{analysis && matches.length ? <MatchList matches={matches} a={analysis} onDecide={decide} onWithdraw={withdraw} /> : <p className="text-sm text-slate-600">No suggestions or decisions yet.</p>}</div>
      </section>
      <section className="card">
        <h2>Skill taxonomy ({SKILLS.length} skills, {CATEGORIES.length} categories)</h2>
        <label className="mt-3 block max-w-sm"><span className="label">Search the taxonomy</span><input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="mt-3 max-h-96 overflow-auto" tabIndex={0} role="region" aria-label="Taxonomy"><table className="tbl min-w-[36rem]"><thead><tr><th>Skill</th><th>Category</th><th>Description</th><th>Words that match</th></tr></thead>
          <tbody>{skills.map((s) => <tr key={s.id}><td className="font-medium">{s.name}</td><td>{s.category}</td><td>{s.description}</td><td className="text-slate-600">{s.aliases.map(displayAlias).join(', ')}{s.cloAliases ? `. In course outcomes only: ${s.cloAliases.join(', ')}` : ''}</td></tr>)}</tbody></table>{!skills.length && <p className="p-3 text-sm">No skill matches this search.</p>}</div>
      </section>
    </div>
  )
}
