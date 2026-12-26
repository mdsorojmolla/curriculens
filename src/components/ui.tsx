import { AlertTriangle, Check, CheckCircle2, CircleDashed, CircleDot, Copy, Info, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { RULES } from '../engine/rules'
import type { Evidence, Status } from '../engine/types'
import { rolesFor, useStore, type Permission } from '../state/store'

const STATUS = {
  Practised: { icon: CheckCircle2, cls: 'border-teal-700 bg-teal-50 text-teal-900' },
  Introduced: { icon: CircleDot, cls: 'border-amber-600 bg-amber-50 text-amber-900' },
  Missing: { icon: CircleDashed, cls: 'border-red-600 bg-red-50 text-red-900' },
}
export function StatusBadge({ status, ai }: { status: Status; ai?: boolean }) {
  const { icon: Icon, cls } = STATUS[status]
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${cls}`}><Icon size={13} aria-hidden />{status}{ai ? ' (AI, accepted)' : ''}</span>
}

export function Rules({ ids }: { ids: string[] }) {
  return <span className="inline-flex flex-wrap gap-1">{ids.map((id) => { const r = RULES.find((x) => x.id === id); return <span key={id} className="rule" title={r ? `${r.title}: ${r.text}` : id}>{id}</span> })}</span>
}

export const SampleTag = ({ children = 'Sample data' }: { children?: ReactNode }) => <span className="inline-block whitespace-nowrap rounded border border-slate-400 px-1.5 py-0.5 text-xs font-medium text-slate-700">{children}</span>

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'ok'; children: ReactNode }) {
  const Icon = tone === 'warn' ? AlertTriangle : tone === 'ok' ? CheckCircle2 : Info
  const cls = tone === 'warn' ? 'border-amber-500 bg-amber-50 text-amber-950' : tone === 'ok' ? 'border-teal-600 bg-teal-50 text-teal-950' : 'border-slate-300 bg-slate-100 text-slate-800'
  return <div role={tone === 'info' ? undefined : 'status'} className={`flex gap-2 rounded-lg border px-3 py-2 text-sm ${cls}`}><Icon size={17} className="mt-0.5 shrink-0" aria-hidden /><div className="min-w-0 flex-1">{children}</div></div>
}

/** Explains why controls are disabled and offers the role that can use them. */
export function RoleNotice({ need, to }: { need: Permission; to: string }) {
  const { can, role, setRole } = useStore()
  if (can(need)) return null
  const target = rolesFor(need)[0]
  return <Notice tone="warn">The {role} role cannot {to}. <button className="link" onClick={() => setRole(target)}>Switch to {target}</button></Notice>
}

/** Plain-text quote with the matched words marked. React escapes the text, so pasted markup is never executed. */
export function Quote({ e }: { e: Pick<Evidence, 'sentence' | 'matched'> }) {
  const i = e.sentence.indexOf(e.matched)
  if (i < 0) return <q className="break-words">{e.sentence}</q>
  return <q className="break-words">{e.sentence.slice(0, i)}<mark>{e.matched}</mark>{e.sentence.slice(i + e.matched.length)}</q>
}

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center"><p className="font-medium text-slate-900">{title}</p>{children && <div className="mx-auto mt-2 max-w-prose text-sm text-slate-600">{children}</div>}</div>
)

export function LoadSample() {
  const { loadSample } = useStore()
  return <Empty title="Your workspace is empty"><p>Load the fictional sample, or add your own programme and job on the admin page.</p><button className="btn-primary mt-3" onClick={loadSample}>Load sample</button></Empty>
}

export function Meter({ value, label }: { value: number; label: string }) {
  return <div role="img" aria-label={`${label}: ${value} out of 100`} className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-teal-700 transition-[width] duration-300" style={{ width: `${value}%` }} /></div>
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true } catch { /* fall through to the older method */ }
  const area = document.createElement('textarea')
  area.value = text
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.append(area)
  area.select()
  const ok = document.execCommand('copy')
  area.remove()
  return ok
}
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle')
  return (
    <button className="btn" onClick={async () => { setState((await copyText(text)) ? 'ok' : 'fail'); setTimeout(() => setState('idle'), 2000) }}>
      {state === 'ok' ? <Check size={16} aria-hidden /> : state === 'fail' ? <X size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
      <span aria-live="polite">{state === 'ok' ? 'Copied' : state === 'fail' ? 'Copy failed, select the text instead' : label}</span>
    </button>
  )
}

export function Select({ label, value, onChange, options, disabled }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; disabled?: boolean }) {
  return (
    <label className="block min-w-0"><span className="label">{label}</span>
      <select className="input" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
    </label>
  )
}

export const Scroll = ({ label, children }: { label: string; children: ReactNode }) => <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={label}>{children}</div>
