import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'

export interface Slide { title: string; body: ReactNode }
export function Deck({ name, slides }: { name: string; slides: Slide[] }) {
  const [i, setI] = useState(0)
  const go = useCallback((d: number) => setI((n) => Math.min(slides.length - 1, Math.max(0, n + d))), [slides.length])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, select, textarea')) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(1) }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1) }
      if (e.key === 'Home') { e.preventDefault(); setI(0) }
      if (e.key === 'End') { e.preventDefault(); setI(slides.length - 1) }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [go, slides.length])
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="sr-only">{name}</h1>
      <section aria-roledescription="slide" aria-label={`Slide ${i + 1} of ${slides.length}`} aria-live="polite" className="flex min-h-[26rem] flex-col rounded-2xl border border-slate-200 bg-white p-6 sm:min-h-[32rem] sm:p-12" data-testid="slide">
        <h2 className="max-w-3xl text-2xl text-balance sm:text-4xl">{slides[i].title}</h2>
        <div className="mt-6 flex-1 space-y-4 text-base leading-relaxed text-slate-800 sm:text-lg">{slides[i].body}</div>
      </section>
      <div className="mt-4 flex items-center justify-between gap-3">
        <button className="btn" disabled={i === 0} onClick={() => go(-1)}><ChevronLeft size={16} aria-hidden />Previous</button>
        <p className="text-sm tabular-nums text-slate-700">{i + 1} of {slides.length}<span className="hidden sm:inline">. Arrow keys work too.</span></p>
        <button className="btn-primary" disabled={i === slides.length - 1} onClick={() => go(1)}>Next<ChevronRight size={16} aria-hidden /></button>
      </div>
    </div>
  )
}
