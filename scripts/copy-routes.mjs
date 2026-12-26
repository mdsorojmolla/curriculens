// GitHub Pages has no rewrites: give every route its own index.html so direct links and refresh work.
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
const routes = ['app', 'features', 'demo-user', 'demo-admin', 'admin', 'data', 'security', 'architecture', 'presentation', 'pitchdeck', 'audit', 'prompt', 'launch']
for (const r of routes) {
  mkdirSync(`dist/${r}`, { recursive: true })
  cpSync('dist/index.html', `dist/${r}/index.html`)
}
cpSync('dist/index.html', 'dist/404.html')
// The AI runtime is loaded from jsDelivr on request, so the bundled copy (27 MB) is never used.
for (const f of readdirSync('dist/assets')) if (f.endsWith('.wasm')) rmSync(`dist/assets/${f}`)
console.log(`copied index.html to ${routes.length} routes and 404.html`)
