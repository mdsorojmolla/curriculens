import { ChevronDown, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { CLAIMS } from '../data/claims'
import { ROLES, useHref, useStore } from '../state/store'
import type { Role } from '../engine/types'
import { Notice } from './ui'

const MAIN: [string, string][] = [['/app/', 'Workspace'], ['/demo-user/', 'Student'], ['/demo-admin/', 'Department'], ['/features/', 'Features'], ['/audit/', 'Audit']]
const MORE: [string, string][] = [['/admin/', 'Admin'], ['/data/', 'Data'], ['/security/', 'Security'], ['/architecture/', 'Architecture'], ['/presentation/', 'Presentation'], ['/pitchdeck/', 'Pitch deck'], ['/launch/', 'Launch'], ['/prompt/', 'Prompt']]
const TITLES = Object.fromEntries([...MAIN, ...MORE].map(([p, t]) => [p.slice(0, -1), t]))

function RoleSwitch() {
  const { role, setRole } = useStore()
  return (
    <label className="flex items-center gap-2 text-sm text-slate-700"><span className="whitespace-nowrap">Demo role</span>
      <select aria-label="Demo role" title="A demonstration of roles, not real access control" className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm" value={role} onChange={(e) => setRole(e.target.value as Role)}>
        {ROLES.map((r) => <option key={r}>{r}</option>)}
      </select>
    </label>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  const { demo, storage } = useStore()
  const href = useHref()
  const [open, setOpen] = useState(false)
  const more = useRef<HTMLDetailsElement>(null)
  const claim = CLAIMS.find((c) => c.id.toLowerCase() === demo)
  const path = pathname.replace(/\/$/, '')
  useEffect(() => {
    setOpen(false)
    if (more.current) more.current.open = false
    window.scrollTo(0, 0)
    document.title = path ? `${TITLES[path] ?? 'Not found'} | CurricuLens` : 'CurricuLens: job skills your curriculum misses'
  }, [path])
  useEffect(() => {
    const close = (e: Event) => {
      if (!more.current?.open) return
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !more.current.contains(e.target as Node)) more.current.open = false
    }
    document.addEventListener('click', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', close) }
  }, [])
  const item = ({ isActive }: { isActive: boolean }) => `block rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-teal-50 text-teal-900' : 'text-slate-700 hover:bg-slate-100'}`
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2">
          <Link to={href('/')} className="mr-2 flex items-center gap-2 text-lg font-semibold text-slate-900"><img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={26} height={26} />CurricuLens</Link>
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {MAIN.map(([p, t]) => <NavLink key={p} to={href(p)} className={item}>{t}</NavLink>)}
            <details ref={more} className="relative">
              <summary className="flex cursor-pointer list-none items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">More <ChevronDown size={15} aria-hidden /></summary>
              <div className="absolute left-0 top-full mt-1 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">{MORE.map(([p, t]) => <NavLink key={p} to={href(p)} className={item}>{t}</NavLink>)}</div>
            </details>
          </nav>
          <div className="ml-auto hidden sm:block"><RoleSwitch /></div>
          <button className="btn ml-auto sm:ml-0 lg:hidden" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>{open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}Menu</button>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label="Mobile" className="max-h-[80vh] overflow-y-auto border-t border-slate-200 px-4 py-3 lg:hidden">
            <div className="grid grid-cols-2 gap-1">{[...MAIN, ...MORE].map(([p, t]) => <NavLink key={p} to={href(p)} className={item}>{t}</NavLink>)}</div>
            <div className="mt-3 sm:hidden"><RoleSwitch /></div>
          </nav>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        {claim && (
          <div className="mb-5"><Notice>
            <strong>{claim.id}. {claim.title}.</strong> {claim.steps}. <span className="text-slate-600">You should see: {claim.expected}.</span>
            <span className="mt-1 block text-slate-600">This demo link uses temporary sample data. Refresh resets it. <a className="link" href={`${import.meta.env.BASE_URL}features/`}>All features</a> · <a className="link" href={`${import.meta.env.BASE_URL}app/`}>My workspace</a></span>
          </Notice></div>
        )}
        {!storage && <div className="mb-5"><Notice tone="warn">This browser blocks storage, so your work is kept in memory only and is lost when you close the tab.</Notice></div>}
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white print:hidden">
        <div className="mx-auto max-w-7xl px-4 py-5 text-sm text-slate-600">
          <p>All institutions, employers, jobs and students shown are fictional sample data. The role switch is a demonstration, not real access control.</p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{[...MAIN, ...MORE].map(([p, t]) => <Link key={p} className="hover:underline" to={href(p)}>{t}</Link>)}</p>
        </div>
      </footer>
    </div>
  )
}
