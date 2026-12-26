export type Depth = 0 | 0.5 | 1
export type Status = 'Missing' | 'Introduced' | 'Practised'
export type Role = 'Viewer' | 'Student' | 'Curriculum Lead' | 'Admin'

export interface Rule { id: string; title: string; text: string }
export interface Institution { id: string; name: string }
export interface Programme { id: string; institutionId: string; name: string; text: string }
export interface Course { id: string; programmeId: string; code: string; title: string }
export interface CLO { id: string; courseId: string; text: string }
export interface Job { id: string; institutionId: string; employer: string; title: string; text: string }
export interface Skill { id: string; name: string; category: string; aliases: string[]; cloAliases?: string[]; description: string; project: string }

export interface Evidence {
  id: string
  skillId: string
  /** CLO id or job id */
  sourceId: string
  sentence: string
  /** The exact words that matched, as they appear in the sentence */
  matched: string
  verb: string | null
  depth: Depth | null
  weight: 1 | 2 | null
  assumed: boolean
  ruleId: string
}

export interface Match {
  id: string
  skillId: string
  cloId: string
  /** CLO text when the suggestion was made: the decision lapses if it changes (R6) */
  cloText: string
  similarity: number
  status: 'suggested' | 'accepted' | 'rejected'
  sessionId: string
  decidedBy: Role | null
  decidedAt: string | null
}

export interface Student { id: string; programmeId: string; alias: string; ratings: Record<string, Depth> }
export interface AuditEvent { id: string; time: string; role: Role; action: string; engine: string; input: string; result: string }

export interface Row {
  skillId: string
  weight: 1 | 2
  assumed: boolean
  depth: Depth
  status: Status
  viaMatch: Match | null
  jobEvidence: Evidence[]
  cloEvidence: Evidence[]
  best: Evidence | null
  reason: string
  ruleIds: string[]
}

export interface Score { value: number | null; earned: number; possible: number }

export interface Change {
  id: string
  kind: 'add-outcome' | 'edit-outcome' | 'add-course' | 'remove-course'
  courseCode: string
  courseTitle?: string
  cloId?: string
  text: string
}

export interface PlanWeek { id: string; week: number; skillId: string; skill: string; task: string; project: string; evidence: string }
export interface Suggestion { skillId: string; cloId: string; similarity: number }
