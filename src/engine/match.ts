import { SKILLS } from './taxonomy'

export interface Hit { skillId: string; start: number; end: number; text: string }

const L = '(?<![\\p{L}\\p{N}_])'
const Rr = '(?![\\p{L}\\p{N}_])'
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

// Case-sensitive patterns of their own (section 2 of the brief): whole symbols only.
const SPECIAL: Record<string, RegExp> = {
  '@cpp': /(?<![\p{L}\p{N}_])C\+\+(?:\d{2})?(?![\p{L}\p{N}_+])/gu,
  '@csharp': /(?<![\p{L}\p{N}_])C#(?![\p{L}\p{N}_#])/gu,
  '@dotnet': /(?<![\p{L}\p{N}_.])\.NET(?![\p{L}\p{N}_])/gu,
  '@c': /(?<![\p{L}\p{N}_&'’.\-‐‑–])(?<!\b(?:Objective|Grade|Vitamin|Series|Plan|Class|Section|Category|Type|Appendix|Option)\s)C(?![\p{L}\p{N}_+#&'’\-‐‑–]|\.[\p{L}\p{N}]|\s(?:level|suite)\b)/gu,
  '@go': /(?<![\p{L}\p{N}_&'’.\-‐‑–])Go(?![\p{L}\p{N}_&'’\-‐‑–]|\.[\p{L}\p{N}]|\s+(?:to|live|above|beyond|through|the|on|out|ahead|further|for|over|back|home|green|getter|digital)\b)/gu,
  '@r': /(?<![\p{L}\p{N}_&'’.\-‐‑–])R(?![\p{L}\p{N}_&'’\-‐‑–]|\.[\p{L}\p{N}]|\s*&|\s+and\s+D\b)/gu,
}

function compile(alias: string): RegExp {
  if (SPECIAL[alias]) return SPECIAL[alias]
  const cs = alias.startsWith('cs:')
  const body = alias.replace(/^cs:/, '').split(/[\s-]+/).map(esc).join('[\\s\\-‐‑–]+')
  // "React to incidents" is a verb, not the library.
  const tail = alias === 'cs:React' ? '(?!\\s+(?:to|quickly|fast|well)\\b)' : ''
  return new RegExp(L + body + Rr + tail, cs ? 'gu' : 'giu')
}

interface Pattern { skillId: string; length: number; re: RegExp }
const build = (cloText: boolean): Pattern[] =>
  SKILLS.flatMap((s) => [...s.aliases, ...(cloText ? s.cloAliases ?? [] : [])].map((a) => ({ skillId: s.id, length: a.replace(/^cs:/, '').length, re: compile(a) })))
    .sort((a, b) => b.length - a.length)

const JOB_PATTERNS = build(false)
const CLO_PATTERNS = build(true)

/** Whole tokens only, longest alias first, and matched text is used once. */
export function findSkills(text: string, source: 'clo' | 'job'): Hit[] {
  const used = new Uint8Array(text.length)
  const hits: Hit[] = []
  for (const p of source === 'clo' ? CLO_PATTERNS : JOB_PATTERNS) {
    for (const m of text.matchAll(p.re)) {
      const start = m.index
      const end = start + m[0].length
      if (used.subarray(start, end).some(Boolean)) continue
      used.fill(1, start, end)
      hits.push({ skillId: p.skillId, start, end, text: m[0] })
    }
  }
  return hits.sort((a, b) => a.start - b.start)
}
