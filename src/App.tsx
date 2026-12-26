import { lazy, Suspense } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import { StoreProvider } from './state/store'

const AppPage = lazy(() => import('./pages/AppPage'))
const StudentPage = lazy(() => import('./pages/StudentPage'))
const DepartmentPage = lazy(() => import('./pages/DepartmentPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const AuditPage = lazy(() => import('./pages/AuditPage'))
const Features = lazy(() => import('./pages/Features'))
const doc = (name: 'DataPage' | 'SecurityPage' | 'ArchitecturePage' | 'PromptPage' | 'LaunchPage') => lazy(() => import('./pages/Docs').then((m) => ({ default: m[name] })))
const deck = (name: 'Presentation' | 'PitchDeck') => lazy(() => import('./pages/Decks').then((m) => ({ default: m[name] })))
const [DataPage, SecurityPage, ArchitecturePage, PromptPage, LaunchPage] = [doc('DataPage'), doc('SecurityPage'), doc('ArchitecturePage'), doc('PromptPage'), doc('LaunchPage')]
const [Presentation, PitchDeck] = [deck('Presentation'), deck('PitchDeck')]

const NotFound = () => <div className="py-16 text-center"><h1>Page not found</h1><p className="mt-2 text-slate-700">This address does not exist in CurricuLens.</p><p className="mt-4 flex justify-center gap-3"><Link className="btn-primary" to="/app/">Open the workspace</Link><Link className="btn" to="/">Home</Link></p></div>
const page = (el: React.ReactNode) => <Suspense fallback={<p role="status" className="text-sm text-slate-600">Loading</p>}>{el}</Suspense>

export default function App() {
  return (
    <StoreProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/app" element={page(<AppPage />)} />
          <Route path="/features" element={page(<Features />)} />
          <Route path="/demo-user" element={page(<StudentPage />)} />
          <Route path="/demo-admin" element={page(<DepartmentPage />)} />
          <Route path="/admin" element={page(<AdminPage />)} />
          <Route path="/audit" element={page(<AuditPage />)} />
          <Route path="/data" element={page(<DataPage />)} />
          <Route path="/security" element={page(<SecurityPage />)} />
          <Route path="/architecture" element={page(<ArchitecturePage />)} />
          <Route path="/presentation" element={page(<Presentation />)} />
          <Route path="/pitchdeck" element={page(<PitchDeck />)} />
          <Route path="/prompt" element={page(<PromptPage />)} />
          <Route path="/launch" element={page(<LaunchPage />)} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </StoreProvider>
  )
}
