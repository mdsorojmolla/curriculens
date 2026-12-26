import { Play } from 'lucide-react'
import { MAX_CHARS } from '../../engine/extract'
import { RoleNotice } from '../../components/ui'
import { useStore } from '../../state/store'

export interface Draft { curriculum: string; job: string }

function Box({ id, label, hint, value, onChange, disabled }: { id: string; label: string; hint: string; value: string; onChange: (v: string) => void; disabled: boolean }) {
  return (
    <div className="min-w-0">
      <label className="label" htmlFor={id}>{label}</label>
      <textarea id={id} className="input min-h-52 leading-relaxed" maxLength={MAX_CHARS} spellCheck={false} disabled={disabled} value={value} aria-describedby={`${id}-hint`} onChange={(e) => onChange(e.target.value.slice(0, MAX_CHARS))} />
      <p id={`${id}-hint`} className="mt-1 text-xs text-slate-600">{hint} {value.length.toLocaleString('en')} of 20,000 characters.{value.length >= MAX_CHARS ? ' Limit reached: any text beyond it was cut.' : ''}</p>
    </div>
  )
}

export function Inputs({ draft, setDraft, onAnalyse, sampleJob }: { draft: Draft; setDraft: (d: Draft) => void; onAnalyse: () => void; sampleJob: string }) {
  const { can } = useStore()
  const locked = !can('edit')
  return (
    <div className="space-y-3">
      <RoleNotice need="edit" to="edit or analyse texts" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Box id="curriculum-text" label="Curriculum: one course per line" hint='Format: CODE Title: outcome | outcome.' value={draft.curriculum} disabled={locked} onChange={(curriculum) => setDraft({ ...draft, curriculum })} />
        <Box id="job-text" label="Job description" hint='Headings such as "Required" and "Preferred" set the weight.' value={draft.job} disabled={locked} onChange={(job) => setDraft({ ...draft, job })} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-primary" disabled={locked} onClick={onAnalyse}><Play size={16} aria-hidden />Analyse</button>
        {draft.job !== sampleJob && <button className="btn" disabled={locked} onClick={() => setDraft({ ...draft, job: sampleJob })}>Use the sample job</button>}
        <p className="text-sm text-slate-600">Text stays in this browser. Do not paste personal data.</p>
      </div>
    </div>
  )
}
