import { findSkills } from './match'
import type { CLO, Course, Depth, Evidence } from './types'

export const MAX_CHARS = 20_000

/* ---------- R2: Bloom verb and depth ---------- */
export const INTRODUCED_VERBS = ['define', 'list', 'describe', 'explain', 'identify', 'discuss', 'remember', 'understand']
export const PRACTISED_VERBS = ['write', 'use', 'apply', 'implement', 'analyse', 'analyze', 'test', 'evaluate', 'design', 'build', 'develop', 'deploy', 'present', 'collaborate', 'create']
// A verb counts at the start of the sentence or after a word that introduces an action,
// so the noun in "the design of databases" is not read as a verb.
const LEADS = new Set(['to', 'and', 'or', 'then', 'can', 'will', 'should', 'must', 'also', 'students', 'learners', 'graduates', 'able'])

export function bloom(sentence: string): { verb: string | null; depth: Depth } {
  const tokens = [...sentence.matchAll(/[\p{L}]+/gu)]
  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i][0].toLowerCase()
    const level = INTRODUCED_VERBS.includes(w) ? 0.5 : PRACTISED_VERBS.includes(w) ? 1 : null
    if (level === null) continue
    const prev = i === 0 ? null : tokens[i - 1]
    const gap = prev ? sentence.slice(prev.index + prev[0].length, tokens[i].index) : ''
    const lead = !prev || LEADS.has(prev[0].toLowerCase()) || prev[0].toLowerCase().endsWith('ly') || /[,:;–—]/.test(gap)
    if (lead) return { verb: tokens[i][0], depth: level }
  }
  return { verb: null, depth: 0.5 }
}

/* ---------- Sentences ---------- */
const ABBREV = /(?:^|\s)(?:e\.g|i\.e|etc|vs|Ltd|Inc|Co|No|Dr|Mr|Ms|Prof|approx)\.$/i

export function splitSentences(text: string): string[] {
  const out: string[] = []
  for (const line of text.split(/\r?\n|\|/)) {
    let start = 0
    for (const m of line.matchAll(/[.!?]+(?=\s|$)/g)) {
      const end = m.index + m[0].length
      if (end < line.trimEnd().length && ABBREV.test(line.slice(start, end))) continue
      out.push(line.slice(start, end))
      start = end
    }
    out.push(line.slice(start))
  }
  return out.map((s) => s.trim()).filter((s) => /[\p{L}\p{N}]/u.test(s))
}

/* ---------- R1: curriculum ---------- */
export interface Curriculum { courses: Course[]; clos: CLO[] }
const COURSE = /^\s*(?:[-*•]\s*)?([A-Z]{2,6}[\s-]?\d{2,4}[A-Z]?)(?![\p{L}\p{N}])\s*([:.\-–—]?)\s*(.*)$/u

export function parseCurriculum(text: string, programmeId: string): Curriculum {
  const courses: Course[] = []
  const outcomes = new Map<string, string[]>()
  let current: Course | null = null
  const open = (code: string, title: string) => {
    const id = `${programmeId}:${code}`
    let c = courses.find((x) => x.id === id)
    if (!c) { c = { id, programmeId, code, title }; courses.push(c); outcomes.set(id, []) }
    current = c
    return c
  }
  for (const line of text.slice(0, MAX_CHARS).split(/\r?\n/)) {
    if (!line.trim()) continue
    const m = COURSE.exec(line)
    let rest = line.replace(/^\s*(?:[-*•]|\d+[.)]|CLO\s*\d+\s*[:.\-])\s*/i, '')
    if (m) {
      const code = m[1].replace(/[\s-]/g, '')
      const body = m[3]
      const colon = body.search(/:(?=\s|$)/)
      if (colon >= 0) { open(code, body.slice(0, colon).trim()); rest = body.slice(colon + 1) }
      else if (m[2] === ':') { open(code, ''); rest = body }
      else { open(code, body.trim()); rest = '' } // a title alone is not evidence
    }
    const course: Course = current ?? open('COURSE', 'No course code given')
    outcomes.get(course.id)!.push(...splitSentences(rest))
  }
  const clos = courses.flatMap((c) => outcomes.get(c.id)!.map((t, i) => ({ id: `${c.code}-${i + 1}`, courseId: c.id, text: t })))
  return { courses, clos }
}

export function closToText({ courses, clos }: Curriculum): string {
  return courses.map((c) => `${c.code}${c.title ? ` ${c.title}` : ''}: ${clos.filter((o) => o.courseId === c.id).map((o) => o.text).join(' | ')}`).join('\n')
}

export function extractCurriculum(clos: CLO[]): Evidence[] {
  const out: Evidence[] = []
  const seen = new Set<string>()
  for (const clo of clos) {
    const { verb, depth } = bloom(clo.text)
    for (const h of findSkills(clo.text, 'clo')) {
      const key = `${h.skillId}|${norm(clo.text)}`
      if (seen.has(key)) continue // R3: exact duplicates count once
      seen.add(key)
      out.push({ id: `E:${clo.id}:${h.skillId}`, skillId: h.skillId, sourceId: clo.id, sentence: clo.text, matched: h.text, verb, depth, weight: null, assumed: false, ruleId: 'R2' })
    }
  }
  return out
}
export const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim()

/* ---------- R4 and R7: job text ---------- */
type Section = 'required' | 'preferred' | 'excluded' | 'none'
const TAIL = '(?:\\s+(?:skills?|qualifications?|experience|knowledge|requirements?|technologies))?(?:\\s*\\([^)]*\\))?\\s*'
const HEADINGS: [Section, RegExp][] = [
  ['excluded', new RegExp(`^(?:not\\s+(?:required|needed|necessary))${TAIL}(?::|$)`, 'i')],
  ['preferred', new RegExp(`^(?:preferred|nice[- ]to[- ]haves?|good[- ]to[- ]haves?|bonus(?:\\s+points)?|desirable|desired|optional|pluses)${TAIL}(?::|$)`, 'i')],
  ['required', new RegExp(`^(?:(?:minimum|basic|key|core|technical|job|our)\\s+)?(?:required|requirements?|must[- ]haves?|essential|qualifications)${TAIL}(?::|$)`, 'i')],
]
const OTHER_HEADING = /^[\p{L}][\p{L}\s&/'’-]{1,40}:\s*$/u

const PREFERRED_CUE = /\b(?:plus|bonus|an? (?:added )?(?:advantage|asset))\b|\bnice[- ]to[- ]have\b|\bgood[- ]to[- ]have\b|\bpreferred\b|\bpreferably\b|\bdesirable\b|\boptional\b/i
const REQUIRED_CUE = /\b(?:required|requires?|mandatory|essential|necessary|needed|must)\b/i
const NEGATION = /\b(?:no|not|never|without|cannot|(?:do|does|is|are|need|wo|ca)n['’]t)\b(?!\s+(?:only|just|limited|merely)\b)/i
const PREDICATE = /\b(?:is|are|required|needed|preferred|necessary|must|plus|bonus|optional)\b/i

interface Clause { text: string; start: number; negated: boolean; cue: 'required' | 'preferred' | null }

/** Split one sentence into clauses, so a negation or "is a plus" touches only its own clause. */
export function clauses(sentence: string): Clause[] {
  const pieces: { text: string; start: number }[] = []
  const re = /;|,|\s+(?:but|however|although|though|whereas|while)\s+(?!also\b)|\s[–—]\s/gi
  let last = 0
  for (const m of sentence.matchAll(re)) { pieces.push({ text: sentence.slice(last, m.index), start: last }); last = m.index + m[0].length }
  pieces.push({ text: sentence.slice(last), start: last })

  // "Docker is not required and Python is required": split "and" between two complete statements.
  const split = pieces.flatMap((p) => {
    const m = [...p.text.matchAll(/\s+and\s+/gi)].find((x) => PREDICATE.test(p.text.slice(0, x.index)) && PREDICATE.test(p.text.slice(x.index + x[0].length)))
    if (!m) return [p]
    const cut = m.index + m[0].length
    return [{ text: p.text.slice(0, m.index), start: p.start }, { text: p.text.slice(cut), start: p.start + cut }]
  })

  const list: Clause[] = split.map((p) => {
    const negated = NEGATION.test(p.text)
    return { ...p, negated, cue: negated ? null : PREFERRED_CUE.test(p.text) ? 'preferred' : REQUIRED_CUE.test(p.text) ? 'required' : null }
  })

  const bare = (c: Clause) => !c.negated && !c.cue
  const joined = (i: number) => sentence[list[i].start - 1] === ',' // only a comma continues a list
  for (let i = 0; i < list.length; i++) {
    // "Python, Java and Docker are a plus": a plural ending covers the comma list before it.
    if (!list[i].negated && list[i].cue && /\b(?:are|all)\b/i.test(list[i].text)) {
      for (let j = i; j > 0 && joined(j) && bare(list[j - 1]); j--) list[j - 1].cue = list[i].cue
    }
    // "Java, C++ are not required" and "No Java, Python or C++ needed": the same idea for negation.
    if (split[i] && NEGATION.test(split[i].text)) {
      if (/\bare(?:\s+not|n['’]t)\b/i.test(split[i].text)) for (let j = i; j > 0 && joined(j) && bare(list[j - 1]); j--) list[j - 1].negated = true
      let end = i + 1
      while (end < list.length && joined(end) && bare(list[end]) && !/\b(?:or|nor)\b/i.test(list[end].text)) end++
      if (end < list.length && joined(end) && !list[end].negated && /\b(?:or|nor)\b/i.test(list[end].text)) {
        for (let j = i + 1; j <= end; j++) { list[j].negated = true; list[j].cue = null }
      }
    }
    // "Docker is not required but is a plus" is a preference, not an exclusion.
    const next = list[i + 1]
    if (split[i] && list[i].negated && next?.cue === 'preferred' && /\bbut\s*$/i.test(sentence.slice(0, next.start)) && findSkills(next.text, 'job').length === 0) {
      list[i].negated = false
      list[i].cue = 'preferred'
    }
  }
  return list
}

export interface JobExtraction { evidence: Evidence[]; excluded: { skillId: string; sentence: string; matched: string }[]; notRecognised: string[] }

export function extractJob(text: string, jobId: string): JobExtraction {
  const evidence: Evidence[] = []
  const excluded: JobExtraction['excluded'] = []
  const unknown: { text: string; inSection: boolean }[] = []
  let section: Section = 'none'
  let n = 0

  for (const raw of splitSentences(text.slice(0, MAX_CHARS))) {
    const sentence = raw
    // Work through the sentence part by part, because a heading can also follow ";".
    let offset = 0
    for (const part of sentence.split(/(?<=;)/)) {
      const base = offset
      offset += part.length
      const lead = /^\s*(?:[-*•#>]+|\d+[.)])?\s*/.exec(part)![0].length
      let body = part.slice(lead).replace(/[;.\s]+$/, '')
      let bodyStart = base + lead
      let isHeading = false
      for (const [kind, re] of HEADINGS) {
        const h = re.exec(body)
        if (h) { section = kind; bodyStart += h[0].length; body = body.slice(h[0].length); isHeading = true; break }
      }
      if (!isHeading && OTHER_HEADING.test(body)) { section = 'none'; continue }
      if (!body.trim()) continue

      for (const c of clauses(body)) {
        const hits = findSkills(c.text, 'job')
        // Case-sensitive neighbours matter at clause edges, so confirm each hit in the full sentence.
        const full = findSkills(sentence, 'job')
        const real = hits.filter((h) => full.some((f) => f.skillId === h.skillId && f.start === bodyStart + c.start + h.start))
        // A longer alias can cross a comma or "and"; never lose it.
        const sectionNow: Section = section
        if (!real.length) {
          const item = c.text.replace(/^\s*(?:and|or)\s+/i, '').trim()
          if (item && !c.negated && item.split(/\s+/).length <= 12) unknown.push({ text: item, inSection: sectionNow !== 'none' || c.cue !== null })
          continue
        }
        for (const h of real) {
          if (c.negated || (sectionNow === 'excluded' && !c.cue)) { excluded.push({ skillId: h.skillId, sentence, matched: h.text }); continue }
          const kind = c.cue ?? (sectionNow === 'preferred' ? 'preferred' : 'required')
          evidence.push({
            id: `E:${jobId}:${++n}`, skillId: h.skillId, sourceId: jobId, sentence, matched: h.text, verb: null, depth: null,
            weight: kind === 'required' ? 2 : 1, assumed: !c.cue && sectionNow === 'none', ruleId: 'R4',
          })
        }
      }
    }
  }
  const items = evidence.length ? unknown.filter((u) => u.inSection) : unknown
  return { evidence, excluded, notRecognised: [...new Set(items.map((u) => u.text))].slice(0, 40) }
}

/** Explains an R8 result when the text is not in a supported language. */
export function languageNote(text: string): string | null {
  const letters = text.match(/\p{L}/gu) ?? []
  if (!letters.length) return null
  const latin = text.match(/\p{Script=Latin}/gu) ?? []
  if (latin.length / letters.length >= 0.5) return null
  const bangla = /\p{Script=Bengali}/u.test(text)
  return `${bangla ? 'This text is in Bangla.' : 'This text is not in English.'} CurricuLens reads English software-role texts only, so it gives no score here.`
}
