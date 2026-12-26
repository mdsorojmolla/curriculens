import { analyse, score } from './analyse'
import { checkPlan, type Rejection } from './guards'
import { skillById } from './taxonomy'
import type { Depth, Job, PlanWeek, Score, Student } from './types'

export interface ReadinessItem { skillId: string; weight: 1 | 2; depth: Depth; sentence: string }
export interface Readiness { items: ReadinessItem[]; score: Score; gaps: ReadinessItem[] }

/** R10: the same formula as R5, using the student's own ratings. */
export function readiness(student: Student, job: Job): Readiness {
  const rows = analyse({ id: 'none', text: '' }, job).rows
  const items = rows.map((r) => ({ skillId: r.skillId, weight: r.weight, depth: student.ratings[r.skillId] ?? (0 as Depth), sentence: r.jobEvidence[0].sentence }))
  const gaps = items.filter((i) => i.depth < 1).sort((a, b) => b.weight - a.weight || a.depth - b.depth)
  return { items, score: score(items), gaps }
}

const STAGES = [
  (s: string, known: boolean) => known ? `Review ${s} and list what you can already do without help.` : `Learn the basics of ${s} and write one page of notes in your own words.`,
  (s: string) => `Work through three small ${s} exercises and record what went wrong.`,
  (s: string) => `Build the project and use ${s} in it from start to finish.`,
  (s: string) => `Ask a classmate or teacher to review your ${s} work, then fix what they find.`,
]
const PROOF = ['One page of notes', 'Three solved exercises with comments', 'A working project with a short README', 'A list of review comments and the fixes you made']
// How the four weeks are shared out for 1, 2, 3 or 4 skills.
const LAYOUT: Record<number, [skill: number, stages: number[]][]> = {
  1: [[0, [0]], [0, [1]], [0, [2]], [0, [3]]],
  2: [[0, [0, 1]], [0, [2]], [1, [0, 1]], [1, [2]]],
  3: [[0, [0, 1]], [0, [2]], [1, [0, 2]], [2, [0, 2]]],
  4: [[0, [0, 2]], [1, [0, 2]], [2, [0, 2]], [3, [0, 2]]],
}

/** Agent D: templates only, no AI model. At most 4 skills, highest weight first. */
export function writePlan(r: Readiness): { weeks: PlanWeek[]; rejected: Rejection[] } {
  const top = r.gaps.slice(0, 4)
  if (!top.length) return { weeks: [], rejected: [] }
  const raw = LAYOUT[top.length].map(([i, stages], w): PlanWeek => {
    const gap = top[i]
    const skill = skillById(gap.skillId)!
    return {
      id: `W${w + 1}`, week: w + 1, skillId: skill.id, skill: skill.name,
      task: stages.map((s) => STAGES[s](skill.name, gap.depth > 0)).join(' '),
      project: `Build ${skill.project}.`, evidence: stages.map((s) => PROOF[s]).join('. ') + '.',
    }
  })
  const { ok, rejected } = checkPlan(raw)
  return { weeks: ok, rejected }
}
