import { Link, Route, Routes } from 'react-router-dom'

const routes = ['app', 'features', 'demo-user', 'demo-admin', 'admin', 'data', 'security', 'architecture', 'presentation', 'pitchdeck', 'audit', 'prompt', 'launch']

function Shell({ name }: { name: string }) {
  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1>CurricuLens</h1>
      <p className="mt-2">See which job skills your curriculum misses, and prove it.</p>
      <p className="mt-2 text-slate-600">The {name} page is being built.</p>
      <nav className="mt-6 flex flex-wrap gap-3">{routes.map((r) => <Link key={r} className="link" to={`/${r}/`}>/{r}</Link>)}</nav>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Shell name="home" />} />
      {routes.map((r) => <Route key={r} path={`/${r}`} element={<Shell name={r} />} />)}
      <Route path="*" element={<Shell name="requested" />} />
    </Routes>
  )
}
