import { describe, expect, it } from 'vitest'
import { INSTITUTION, JOBS, PROGRAMMES, SAMPLE_CHANGES, STUDENTS } from '../data/sample'
import { analyse, isLapsed, isLive } from './analyse'
import { bloom, extractCurriculum, extractJob, languageNote, parseCurriculum, splitSentences } from './extract'
import { checkEvidence, checkPlan, checkRows, checkSuggestions, isEvidence, isSuggestion } from './guards'
import { findSkills } from './match'
import { readiness, writePlan } from './plan'
import { RULES } from './rules'
import { findMatches, THRESHOLD, type Embed } from './semantic'
import { applyChange, changeType, simulate } from './simulate'
import { CATEGORIES, SKILLS } from './taxonomy'
import type { Job, Match } from './types'

const CSE = PROGRAMMES[0]
const BACKEND = JOBS[0]
const cse305 = 'Build server endpoints that exchange JSON data over HTTP.'
// A made-up match: it tests the approval rule only and says nothing about the AI model.
const fakeMatch = (over: Partial<Match> = {}): Match => ({
  id: 'M1', skillId: 'rest-apis', cloId: 'CSE305-1', cloText: cse305, similarity: 0.5, status: 'accepted', sessionId: 'test', decidedBy: 'Curriculum Lead', decidedAt: '2026-01-01T00:00:00Z', ...over,
})
const jobSkills = (text: string) => extractJob(text, 'j').evidence.map((e) => e.skillId)
const names = (text: string, src: 'clo' | 'job' = 'job') => findSkills(text, src).map((h) => h.skillId)
const depths = (a: ReturnType<typeof analyse>) => Object.fromEntries(a.rows.map((r) => [r.skillId, r.depth]))

describe('sample case', () => {
  it('stores rules R1 to R10 and a taxonomy of about 60 skills in 8 categories', () => {
    expect(RULES.map((r) => r.id)).toEqual(['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10'])
    expect(CATEGORIES).toHaveLength(8)
    expect(SKILLS.length).toBeGreaterThanOrEqual(55)
    expect(new Set(SKILLS.map((s) => s.id)).size).toBe(SKILLS.length)
  })
  it('stores the CSE curriculum as 9 CLO records with exact CSE311 sentences (R1)', () => {
    const { clos, courses } = parseCurriculum(CSE.text, CSE.id)
    expect(courses).toHaveLength(8)
    expect(clos).toHaveLength(9)
    expect(clos.find((c) => c.id === 'CSE311-1')?.text).toBe('Describe the purpose of software testing.')
    expect(clos.find((c) => c.id === 'CSE311-2')?.text).toBe('Explain how Git supports version control.')
  })
  it('scores 60 with the expected depth for all 12 skills (R5)', () => {
    const a = analyse(CSE, BACKEND)
    expect(a.score).toEqual({ earned: 12, possible: 20, value: 60 })
    expect(depths(a)).toEqual({
      programming: 1, 'data-structures': 1, oop: 1, sql: 1, teamwork: 1, communication: 1,
      'version-control': 0.5, testing: 0.5, 'rest-apis': 0, containerisation: 0, cicd: 0, cloud: 0,
    })
    expect(a.rejected).toEqual([])
  })
  it('scores 65 after the REST APIs match is accepted, and 60 while it is only suggested (R6)', () => {
    expect(analyse(CSE, BACKEND, [fakeMatch({ status: 'suggested', decidedBy: null, decidedAt: null })]).score.value).toBe(60)
    expect(analyse(CSE, BACKEND, [fakeMatch({ status: 'rejected' })]).score.value).toBe(60)
    const a = analyse(CSE, BACKEND, [fakeMatch()])
    expect(a.score).toEqual({ earned: 13, possible: 20, value: 65 })
    expect(a.cloEvidence.some((e) => e.skillId === 'rest-apis')).toBe(false)
  })
  it('moves 65, 75, 80 in the simulator and returns to 60 on Undo', () => {
    const s = simulate(CSE, BACKEND, [], SAMPLE_CHANGES)
    expect(s.steps.map((x) => x.after)).toEqual([65, 75, 80])
    expect(s.analysis.score).toEqual({ earned: 16, possible: 20, value: 80 })
    expect(s.steps.map((x) => x.type)).toEqual(['Minor', 'Minor', 'Minor'])
    expect(simulate(CSE, BACKEND, [], []).analysis.score.value).toBe(60)
  })
  it('scores 85 with all three changes and the accepted match', () => {
    expect(simulate(CSE, BACKEND, [fakeMatch()], SAMPLE_CHANGES).analysis.score).toEqual({ earned: 17, possible: 20, value: 85 })
  })
  it('recognises every listed item in the five sample jobs', () => {
    for (const p of PROGRAMMES) for (const j of JOBS) {
      const a = analyse(p, j)
      expect(a.notRecognised).toEqual([])
      expect(a.rows).toHaveLength(j.text.split(';').length + 1)
      expect(a.rejected).toEqual([])
    }
    expect(STUDENTS).toHaveLength(12)
    expect(INSTITUTION.name).toBe('Sample University')
  })
})

describe('matching (section 2)', () => {
  it('reads C/C++ as both languages', () => expect(names('C/C++').sort()).toEqual(['c', 'cpp']))
  it.each(['R&D', 'Objective-C', 'C-level', 'Go to market', 'internet'])('finds nothing in %s', (t) => expect(names(t)).toEqual([]))
  it('does not read JavaScript as Java', () => expect(names('JavaScript')).toEqual(['javascript']))
  it('keeps short names case-sensitive', () => {
    expect(names('C, C++, C#, Go, R and .NET').sort()).toEqual(['c', 'cpp', 'csharp', 'dotnet', 'go', 'r'])
    expect(names('c, go, r and .net')).toEqual([])
  })
  it('finds C at the end of a sentence', () => expect(names('Trace execution in C.')).toEqual(['c']))
  it('uses the longest alias first and matched text once', () => expect(names('object-oriented programming')).toEqual(['oop']))
  it('never reads HTTP, JSON, server endpoints or API as REST APIs', () => {
    expect(names(cse305, 'clo')).toEqual([])
    expect(names('HTTP; JSON; server endpoints; API')).toEqual([])
    expect(names('REST APIs')).toEqual(['rest-apis'])
  })
  it('uses teamwork and communication aliases on CLO text only', () => {
    expect(names('Join our team')).toEqual([])
    expect(names('Collaborate in a team', 'clo')).toEqual(['teamwork'])
    expect(names('Present a technical report', 'clo')).toEqual(['communication'])
  })
})

describe('job text (R4 and R7)', () => {
  const weights = (t: string) => Object.fromEntries(analyse({ id: 'x', text: '' }, { ...BACKEND, id: 'j', text: t }).rows.map((r) => [r.skillId, r.weight]))
  it('negation covers its own clause only', () => {
    expect(jobSkills('No Java needed, but Python is required')).toEqual(['python'])
    expect(jobSkills('Docker is not required and Python is required')).toEqual(['python'])
    expect(jobSkills("You don't need Kubernetes; Linux is required")).toEqual(['linux'])
    expect(jobSkills('No Java, Python or PHP needed. SQL is required.')).toEqual(['sql'])
  })
  it('"not only" is not negation', () => expect(jobSkills('We use not only Java but also Python').sort()).toEqual(['java', 'python']))
  it('a heading applies until the next heading', () => expect(weights('Must have:\n- Java\n- SQL\nNice to have:\n- Docker\n- AWS')).toEqual({ java: 2, sql: 2, containerisation: 1, cloud: 1 }))
  it('wording beside a skill overrides the heading', () => {
    expect(weights('Required: Python; Docker is a plus')).toEqual({ python: 2, containerisation: 1 })
    expect(weights('Preferred: Java; Python is required')).toEqual({ java: 1, python: 2 })
    expect(weights('Required: SQL. Python, Java and Docker are a plus.')).toEqual({ sql: 2, python: 1, java: 1, containerisation: 1 })
  })
  it('treats unstated skills as required and says so', () => {
    const e = extractJob('We work with Python and SQL.', 'j').evidence
    expect(e.every((x) => x.weight === 2 && x.assumed)).toBe(true)
  })
  it('counts a skill once when listed twice, and required wins', () => expect(weights('Preferred: Docker. Required: Docker containers; Java')).toEqual({ containerisation: 2, java: 2 }))
  it('lists items outside software roles as not recognised', () => expect(extractJob('Required: Python; forklift driving', 'j').notRecognised).toEqual(['forklift driving']))
})

describe('curriculum text (R1 to R3)', () => {
  it('reads the first Bloom verb', () => {
    expect(bloom('Describe and then build a database.')).toEqual({ verb: 'Describe', depth: 0.5 })
    expect(bloom('Students will be able to design databases.')).toEqual({ verb: 'design', depth: 1 })
    expect(bloom('Principles in the design of databases.')).toEqual({ verb: null, depth: 0.5 })
  })
  it('treats a sentence with no known verb as Introduced', () => expect(extractCurriculum(parseCurriculum('CSE1 X', 'p').clos.concat({ id: 'A-1', courseId: 'A', text: 'Overview of Docker.' }))[0].depth).toBe(0.5))
  it('does not use a course title as evidence', () => expect(analyse({ id: 'p', text: 'CSE450 Cloud Computing\nCSE451 Machine Learning: Write reports.' }, BACKEND).cloEvidence).toEqual([]))
  it('counts exact duplicate outcomes once and uses the deepest', () => {
    const a = analyse({ id: 'p', text: 'CSE1: Not a course\nCSE311 SE: Describe software testing. | Describe software testing. | Apply software testing.' }, BACKEND)
    const row = a.rows.find((r) => r.skillId === 'testing')!
    expect(row.cloEvidence).toHaveLength(2)
    expect(row.depth).toBe(1)
  })
  it('splits outcomes at "|" and sentence end without breaking names', () => expect(splitSentences('Use Node.js in labs. Explain e.g. Git | Test code')).toEqual(['Use Node.js in labs.', 'Explain e.g. Git', 'Test code']))
})

describe('empty and unsupported text (R8)', () => {
  const job = (text: string): Job => ({ ...BACKEND, text })
  it('gives no score for empty text', () => {
    expect(analyse(CSE, job('')).score.value).toBeNull()
    expect(analyse({ id: 'p', text: '' }, BACKEND).score.value).toBe(0)
  })
  it('gives no score for Bangla text and explains why', () => {
    const bangla = 'প্রয়োজনীয় দক্ষতা: প্রোগ্রামিং এবং ডাটাবেস'
    expect(analyse(CSE, job(bangla)).score.value).toBeNull()
    expect(languageNote(bangla)).toContain('Bangla')
    expect(languageNote('Python is required')).toBeNull()
  })
  it('handles text at the 20,000 character limit', () => expect(analyse({ id: 'p', text: 'x '.repeat(10_000) }, job('Python; '.repeat(2_500))).rows).toHaveLength(1))
})

describe('AI decisions (R6)', () => {
  const clos = parseCurriculum(CSE.text, CSE.id).clos
  // A fake embedder that puts every text on one axis. It tests the harness, not the model.
  const same: Embed = async (texts) => texts.map(() => [1, 0])
  it('an acceptance lapses when the CLO text changes', () => {
    const m = fakeMatch()
    expect(isLive(m, clos)).toBe(true)
    const edited = applyChange(CSE.text, { id: 'e', kind: 'edit-outcome', courseCode: 'CSE305', cloId: 'CSE305-1', text: 'Build pages.' }, CSE.id)
    expect(isLapsed(m, parseCurriculum(edited, CSE.id).clos)).toBe(true)
    expect(analyse({ id: CSE.id, text: edited }, BACKEND, [m]).score.value).toBe(60)
  })
  it('a rejected match is not repeated unless the CLO text changes', async () => {
    const only = [clos.find((c) => c.id === 'CSE305-1')!]
    const rejected = [fakeMatch({ status: 'rejected' })]
    expect((await findMatches(same, ['rest-apis'], only, [])).suggestions).toHaveLength(1)
    expect((await findMatches(same, ['rest-apis'], only, rejected)).suggestions).toHaveLength(0)
    expect((await findMatches(same, ['rest-apis'], [{ ...only[0], text: 'Build web services.' }], rejected)).suggestions).toHaveLength(1)
  })
  it('gives no suggestion below 0.45', async () => {
    const low: Embed = async (texts) => texts.map((_, i) => (i === 0 ? [1, 0] : [0.44, 0.898]))
    const r = await findMatches(low, ['rest-apis'], [clos[4]], [])
    expect(THRESHOLD).toBe(0.45)
    expect(r.suggestions).toEqual([])
    expect(r.none).toHaveLength(1)
  })
})

describe('type guards and output checks', () => {
  const a = analyse(CSE, BACKEND)
  it('rejects wrong shapes and values out of range', () => {
    expect(isEvidence({ ...a.cloEvidence[0], depth: 2 })).toBe(false)
    expect(isEvidence(null)).toBe(false)
    expect(isSuggestion({ skillId: 'x', cloId: 'y', similarity: NaN })).toBe(false)
    expect(checkRows([{ skillId: 'c', weight: 3 }]).rejected).toHaveLength(1)
    expect(checkPlan([{ week: 9 }]).rejected).toHaveLength(1)
  })
  it('rejects a quote that is not in the source and an unknown ID', () => {
    const e = a.cloEvidence[0]
    expect(checkEvidence([{ ...e, sentence: 'Invented sentence.' }], a.curriculum.clos, null).ok).toEqual([])
    expect(checkEvidence([{ ...e, sourceId: 'CSE999-1' }], a.curriculum.clos, null).ok).toEqual([])
    expect(checkSuggestions([{ skillId: 'rest-apis', cloId: 'NOPE', similarity: 0.9 }], a.curriculum.clos, ['rest-apis'], THRESHOLD).ok).toEqual([])
  })
})

describe('changes, readiness and plan', () => {
  it('labels outcome changes minor and course changes major (R9)', () => {
    expect(changeType(SAMPLE_CHANGES[0])).toBe('Minor')
    expect(changeType({ id: 'x', kind: 'add-course', courseCode: 'CSE450', text: 'Deploy services on AWS.' })).toBe('Major')
    expect(changeType({ id: 'x', kind: 'remove-course', courseCode: 'CSE101', text: '' })).toBe('Major')
  })
  it('adds and removes courses', () => {
    const added = simulate(CSE, BACKEND, [], [{ id: 'x', kind: 'add-course', courseCode: 'CSE450', courseTitle: 'Cloud', text: 'Deploy services on AWS.' }])
    expect(added.analysis.score.value).toBe(65)
    expect(simulate(CSE, BACKEND, [], [{ id: 'x', kind: 'remove-course', courseCode: 'CSE101', text: '' }]).analysis.score.value).toBe(50)
  })
  it('uses the R5 formula on self-reported ratings (R10)', () => {
    expect(readiness({ id: 's', programmeId: 'cse', alias: 'Student 00', ratings: { programming: 1 } }, BACKEND).score).toEqual({ earned: 2, possible: 20, value: 10 })
  })
  it('writes a 4-week plan with at most 4 skills, highest weight first', () => {
    for (const s of STUDENTS) for (const j of JOBS) {
      const r = readiness(s, j)
      const { weeks, rejected } = writePlan(r)
      expect(rejected).toEqual([])
      expect(weeks).toHaveLength(r.gaps.length ? 4 : 0)
      const w = r.gaps.map((g) => g.weight)
      expect(w).toEqual([...w].sort((x, y) => y - x))
      expect(new Set(weeks.map((x) => x.project)).size).toBe(Math.min(4, r.gaps.length))
    }
  })
})
