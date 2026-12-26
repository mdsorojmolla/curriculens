import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { JOBS, PROGRAMMES, STUDENTS } from '../data/sample'
import { analyse, isLapsed, isLive, type Analysis } from '../engine/analyse'
import { parseCurriculum } from '../engine/extract'
import type { AuditEvent, Change, Job, Match, Programme, Role, Student } from '../engine/types'

export interface Workspace {
  version: 1
  programmes: Programme[]
  jobs: Job[]
  students: Student[]
  programmeId: string
  jobId: string
  /** Simulated changes, kept apart from the curriculum itself */
  changes: Change[]
  matches: Match[]
  audit: AuditEvent[]
}

const PREFIX = 'curriculens:'
const KEY = `${PREFIX}workspace`
const ROLE_KEY = `${PREFIX}role`
const MARKER = `${PREFIX}deleted`

export const SESSION_ID = Math.random().toString(36).slice(2)
export const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

const sample = (): Workspace => ({ version: 1, programmes: PROGRAMMES, jobs: JOBS, students: STUDENTS, programmeId: PROGRAMMES[0].id, jobId: JOBS[0].id, changes: [], matches: [], audit: [] })
const empty = (): Workspace => ({ version: 1, programmes: [], jobs: [], students: [], programmeId: '', jobId: '', changes: [], matches: [], audit: [] })

const isWorkspace = (x: unknown): x is Workspace => {
  const w = x as Workspace
  return !!w && w.version === 1 && [w.programmes, w.jobs, w.students, w.changes, w.matches, w.audit].every(Array.isArray) &&
    w.programmes.every((p) => typeof p?.id === 'string' && typeof p.text === 'string') && w.jobs.every((j) => typeof j?.id === 'string' && typeof j.text === 'string')
}

function readSaved(): { workspace: Workspace; storage: boolean } {
  try {
    localStorage.setItem(`${PREFIX}probe`, '1')
    localStorage.removeItem(`${PREFIX}probe`)
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (isWorkspace(parsed)) return { workspace: parsed, storage: true }
    }
    return { workspace: localStorage.getItem(MARKER) ? empty() : sample(), storage: true }
  } catch (e) {
    return { workspace: sample(), storage: !(e instanceof SyntaxError) ? false : true }
  }
}

const PERMISSIONS = {
  rate: ['Student', 'Admin'],
  edit: ['Curriculum Lead', 'Admin'],
  approve: ['Curriculum Lead', 'Admin'],
  manage: ['Admin'],
  act: ['Student', 'Curriculum Lead', 'Admin'],
} satisfies Record<string, Role[]>
export type Permission = keyof typeof PERMISSIONS
export const ROLES: Role[] = ['Viewer', 'Student', 'Curriculum Lead', 'Admin']
export const rolesFor = (p: Permission): Role[] => PERMISSIONS[p]
const routeRole = (path: string): Role => (path.startsWith('/demo-user') ? 'Student' : path.startsWith('/admin') ? 'Admin' : 'Curriculum Lead')

interface Store {
  ws: Workspace
  update: (fn: (w: Workspace) => Workspace) => void
  log: (action: string, engine: string, input: string, result: string) => void
  demo: string | null
  storage: boolean
  role: Role
  setRole: (r: Role) => void
  can: (p: Permission) => boolean
  programme: Programme | null
  job: Job | null
  analysis: Analysis | null
  liveMatches: Match[]
  lapsed: Match[]
  loadSample: () => void
  deleteAll: () => Promise<void>
}

const Ctx = createContext<Store | null>(null)
export const useStore = () => useContext(Ctx)!

/** ?demo=fN works on a fresh in-memory copy of the sample and never touches saved data. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const demo = /^f(?:10|[1-9])$/.exec(new URLSearchParams(useLocation().search).get('demo') ?? '')?.[0] ?? null
  return <Provider key={demo ?? 'saved'} demo={demo}>{children}</Provider>
}

function Provider({ demo, children }: { demo: string | null; children: ReactNode }) {
  const { pathname } = useLocation()
  const [initial] = useState(() => (demo ? { workspace: sample(), storage: true } : readSaved()))
  const [ws, setWs] = useState<Workspace>(initial.workspace)
  const [storage, setStorage] = useState(initial.storage)
  const [chosen, setChosen] = useState<Role | null>(() => {
    if (demo) return null
    try { const r = localStorage.getItem(ROLE_KEY) as Role | null; return r && ROLES.includes(r) ? r : null } catch { return null }
  })
  const dirty = useRef(false)
  const role = chosen ?? routeRole(pathname)

  // Save only after a real change, so simply visiting a page writes nothing.
  useEffect(() => {
    if (demo || !storage || !dirty.current) return
    try { localStorage.setItem(KEY, JSON.stringify(ws)) } catch { setStorage(false) }
  }, [ws, demo, storage])

  const update = useCallback((fn: (w: Workspace) => Workspace) => { dirty.current = true; setWs(fn) }, [])
  const log = useCallback((action: string, engine: string, input: string, result: string) => {
    update((w) => ({ ...w, audit: [{ id: uid('A'), time: new Date().toISOString(), role, action, engine, input, result }, ...w.audit].slice(0, 500) }))
  }, [role, update])

  const setRole = useCallback((r: Role) => {
    setChosen(r)
    if (!demo) try { localStorage.setItem(ROLE_KEY, r) } catch { /* kept in memory */ }
  }, [demo])

  const programme = ws.programmes.find((p) => p.id === ws.programmeId) ?? ws.programmes[0] ?? null
  const job = ws.jobs.find((j) => j.id === ws.jobId) ?? ws.jobs[0] ?? null
  const mine = useMemo(() => ws.matches.filter((m) => m.id.startsWith(`${programme?.id}|`)), [ws.matches, programme?.id])
  const analysis = useMemo(() => (programme ? analyse(programme, job, mine) : null), [programme, job, mine])
  const lapsed = useMemo(() => (programme ? mine.filter((m) => isLapsed(m, parseCurriculum(programme.text, programme.id).clos)) : []), [mine, programme])
  const liveMatches = useMemo(() => (analysis ? mine.filter((m) => isLive(m, analysis.curriculum.clos)) : []), [mine, analysis])

  const loadSample = () => {
    if (!demo) try { localStorage.removeItem(MARKER) } catch { /* storage blocked */ }
    update(() => sample())
  }
  const deleteAll = async () => {
    dirty.current = false
    setWs(empty())
    setChosen(null)
    if (demo) return // a demo link never touches saved data
    try {
      Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k))
      localStorage.setItem(MARKER, '1')
    } catch { /* storage blocked */ }
    try { await caches.delete('transformers-cache') } catch { /* cache API not available */ }
  }

  return (
    <Ctx.Provider value={{ ws, update, log, demo, storage, role, setRole, can: (p) => (PERMISSIONS[p] as Role[]).includes(role), programme, job, analysis, liveMatches, lapsed, loadSample, deleteAll }}>
      {children}
    </Ctx.Provider>
  )
}

/** Keeps a visitor inside the demo state when they move between pages. */
export function useHref() {
  const { demo } = useStore()
  return (path: string) => (demo ? `${path}?demo=${demo}` : path)
}
