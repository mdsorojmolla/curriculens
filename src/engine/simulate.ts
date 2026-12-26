import { closToText, parseCurriculum, splitSentences } from './extract'
import { analyse, type Analysis } from './analyse'
import { displayAlias, skillById } from './taxonomy'
import { findSkills } from './match'
import type { Change, Job, Match, Programme, Skill } from './types'

/** R9. The university's own policy decides approval. */
export const changeType = (c: Change): 'Minor' | 'Major' => (c.kind === 'add-course' || c.kind === 'remove-course' ? 'Major' : 'Minor')

/** Applies one change to the curriculum text and returns new text. The original is never altered. */
export function applyChange(text: string, change: Change, programmeId = 'sim'): string {
  const cur = parseCurriculum(text, programmeId)
  const course = cur.courses.find((c) => c.code === change.courseCode)
  const sentence = splitSentences(change.text).join(' | ')
  if (change.kind === 'add-course') {
    if (course) return text
    return `${closToText(cur)}\n${change.courseCode}${change.courseTitle ? ` ${change.courseTitle}` : ''}: ${sentence}`
  }
  if (!course) return text
  if (change.kind === 'remove-course') return closToText({ courses: cur.courses.filter((c) => c.id !== course.id), clos: cur.clos.filter((o) => o.courseId !== course.id) })
  if (change.kind === 'edit-outcome') return closToText({ courses: cur.courses, clos: cur.clos.map((o) => (o.id === change.cloId ? { ...o, text: change.text.trim() } : o)) })
  const last = cur.clos.filter((o) => o.courseId === course.id).length + 1
  return closToText({ courses: cur.courses, clos: [...cur.clos, { id: `${course.code}-${last}`, courseId: course.id, text: change.text.trim() }] })
}

export interface Simulation { analysis: Analysis; steps: { change: Change; type: 'Minor' | 'Major'; before: number | null; after: number | null; changed: string[] }[] }

export function simulate(programme: Programme, job: Job | null, matches: Match[], changes: Change[]): Simulation {
  let text = programme.text
  let current = analyse(programme, job, matches)
  const steps: Simulation['steps'] = []
  for (const change of changes) {
    text = applyChange(text, change, programme.id)
    const next = analyse({ id: programme.id, text }, job, matches)
    const before = new Map(current.rows.map((r) => [r.skillId, r.status]))
    steps.push({
      change, type: changeType(change), before: current.score.value, after: next.score.value,
      changed: next.rows.filter((r) => before.get(r.skillId) !== r.status).map((r) => `${skillById(r.skillId)?.name}: ${before.get(r.skillId)} to ${r.status}`),
    })
    current = next
  }
  return { analysis: current, steps }
}

// Use the skill's own name when the rules can read it back, otherwise its first alias.
const label = (s: Skill) => (findSkills(s.name, 'clo').some((h) => h.skillId === s.id) ? s.name : displayAlias(s.aliases[0]))

/** Generated suggestions for any curriculum: the gaps that would add most, each as one practical outcome. */
export function suggestChanges(a: Analysis, limit = 3): Change[] {
  const last = a.curriculum.courses.at(-1)
  if (!last) return []
  return a.rows.filter((r) => r.depth < 1).sort((x, y) => y.weight * (1 - y.depth) - x.weight * (1 - x.depth)).slice(0, limit).map((r) => {
    const skill = skillById(r.skillId)!
    const course = r.best ? a.curriculum.clos.find((c) => c.id === r.best!.sourceId)?.courseId : undefined
    return { id: `S:${r.skillId}`, kind: 'add-outcome', courseCode: a.curriculum.courses.find((c) => c.id === course)?.code ?? last.code, text: `Apply ${label(skill)} in an assessed practical task.` }
  })
}
