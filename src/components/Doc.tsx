import type { ReactNode } from 'react'
import { LIMITS } from '../data/facts'

/** One template for every document page: a lead sentence, content, then limits. */
export function Doc({ title, lead, limits = LIMITS, children }: { title: string; lead: string; limits?: string[] | null; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-4xl space-y-8">
      <header><h1>{title}</h1><p className="mt-2 max-w-prose text-slate-700">{lead}</p></header>
      {children}
      {limits && <Section title="Limits"><ul className="list-disc space-y-1 pl-5 text-sm">{limits.map((l) => <li key={l}>{l}</li>)}</ul></Section>}
    </article>
  )
}
export const Section = ({ title, children }: { title: string; children: ReactNode }) => <section><h2>{title}</h2><div className="mt-3 max-w-none space-y-3 text-sm leading-relaxed text-slate-800">{children}</div></section>
export const Ext = ({ href, children }: { href: string; children: ReactNode }) => <a className="link break-words" href={href} target="_blank" rel="noreferrer">{children}</a>
