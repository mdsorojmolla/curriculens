import { extractCurriculum, extractJob, norm, parseCurriculum, type Curriculum, type JobExtraction } from './extract'
import { checkEvidence, checkRows, type Rejection } from './guards'
import { skillName } from './taxonomy'
import type { CLO, Depth, Evidence, Job, Match, Row, Score, Status } from './types'

export interface Trace { agent: string; engine: string; input: string; output: string; ms: number }
export interface Analysis {
  curriculum: Curriculum
  cloEvidence: Evidence[]
  job: Job | null
  jobEvidence: Evidence[]
  excluded: JobExtraction['excluded']
  notRecognised: string[]
  rows: Row[]
  score: Score
  rejected: Rejection[]
  trace: Trace[]
}

/** R5 and R10: the only place in the app where a score is calculated. */
export function score(items: { weight: number; depth: number }[]): Score {
  const possible = items.reduce((s, i) => s + i.weight, 0)
  const earned = items.reduce((s, i) => s + i.weight * i.depth, 0)
  return { earned, possible, value: possible === 0 ? null : Math.round((earned / possible) * 100) }
}

export const statusOf = (d: Depth): Status => (d === 1 ? 'Practised' : d === 0.5 ? 'Introduced' : 'Missing')

/** R6: an accepted match is live only while the CLO text it was accepted for is unchanged. */
export const isLive = (m: Match, clos: CLO[]) => m.status === 'accepted' && clos.some((c) => c.id === m.cloId && norm(c.text) === norm(m.cloText))
export const isLapsed = (m: Match, clos: CLO[]) => m.status === 'accepted' && !isLive(m, clos)

function gapRows(jobEvidence: Evidence[], cloEvidence: Evidence[], matches: Match[], clos: CLO[]): Row[] {
  const ids = [...new Set(jobEvidence.map((e) => e.skillId))]
  return ids.map((skillId): Row => {
    const jobs = jobEvidence.filter((e) => e.skillId === skillId)
    const weight = jobs.some((e) => e.weight === 2) ? 2 : 1 // R4: required wins
    const assumed = jobs.filter((e) => e.weight === weight).every((e) => e.assumed)
    const evidence = cloEvidence.filter((e) => e.skillId === skillId)
    const best = evidence.reduce<Evidence | null>((a, e) => (!a || (e.depth ?? 0) > (a.depth ?? 0) ? e : a), null) // R3: deepest
    const viaMatch = best ? null : matches.find((m) => m.skillId === skillId && isLive(m, clos)) ?? null
    const depth: Depth = best ? best.depth! : viaMatch ? 0.5 : 0
    const reason = best
      ? best.verb
        ? `${best.sourceId} uses the verb "${best.verb.toLowerCase()}", so the skill counts as ${statusOf(depth)} (R2).`
        : `${best.sourceId} has no known Bloom verb, so the skill counts as Introduced (R2).`
      : viaMatch
        ? `A person accepted the AI suggestion ${viaMatch.cloId}, so the skill counts as Introduced (R6).`
        : 'No course outcome names this skill, so it is Missing (R3).'
    return { skillId, weight, assumed, depth, status: statusOf(depth), viaMatch, jobEvidence: jobs, cloEvidence: evidence, best, reason, ruleIds: ['R4', ...(best ? ['R2', 'R3'] : viaMatch ? ['R6'] : ['R3'])] }
  })
}

const now = () => performance.now()

/** Runs Agent A (rules) and Agent C (calculation), checking each output before it is used. */
export function analyse(programme: { id: string; text: string }, job: Job | null, matches: Match[] = []): Analysis {
  const t0 = now()
  const curriculum = parseCurriculum(programme.text, programme.id)
  const rawJob = job ? extractJob(job.text, job.id) : { evidence: [], excluded: [], notRecognised: [] }
  const a1 = checkEvidence(extractCurriculum(curriculum.clos), curriculum.clos, null)
  const a2 = checkEvidence(rawJob.evidence, [], job)
  const t1 = now()
  const c = checkRows(gapRows(a2.ok, a1.ok, matches, curriculum.clos))
  const result = score(c.ok)
  const t2 = now()
  return {
    curriculum, job, cloEvidence: a1.ok, jobEvidence: a2.ok, excluded: rawJob.excluded, notRecognised: rawJob.notRecognised,
    rows: c.ok, score: result, rejected: [...a1.rejected, ...a2.rejected, ...c.rejected],
    trace: [
      { agent: 'Agent A, Evidence Extractor', engine: 'Rules (no AI model)', input: `${curriculum.clos.length} course outcomes, ${job ? 1 : 0} job`, output: `${a1.ok.length + a2.ok.length} evidence records`, ms: t1 - t0 },
      { agent: 'Agent C, Gap Analyst', engine: 'Calculation (no AI model)', input: `${a2.ok.length} job and ${a1.ok.length} course records, ${matches.filter((m) => isLive(m, curriculum.clos)).length} accepted matches`, output: `${c.ok.length} skills, score ${result.value ?? 'none'}`, ms: t2 - t1 },
    ],
  }
}

export const missingSkills = (a: Analysis) => a.rows.filter((r) => r.status === 'Missing').map((r) => r.skillId)
export const describeSkills = (ids: string[]) => ids.map(skillName).join(', ')
