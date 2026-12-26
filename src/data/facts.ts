/** Shared facts for every document page. Figures that come from the engine are calculated on the page, not written here. */
export const MESSAGE = 'See which job skills your curriculum misses, and prove it.'
export const FOUNDER = 'Built by a CSE student in Bangladesh who has helped teach introductory programming.'
export const REPO = 'https://github.com/mdsorojmolla/curriculens'

export const SOURCES = {
  lfs: { label: 'Dhaka Tribune, on the Bangladesh Labour Force Survey 2023', url: 'https://www.dhakatribune.com/bangladesh/415371/graduate-unemployment-reaches-906-000-amid-skills' },
  baete: { label: 'BAETE accreditation manual', url: 'https://baetebangladesh.org/v.2.1_07.06.2022-Final-2.pdf' },
  law: { label: 'Personal Data Protection Act 2026, Laws of Bangladesh', url: 'https://bdlaws.minlaw.gov.bd/act-1692.html' },
  skillabi: { label: 'Lightcast Skillabi', url: 'https://lightcast.io/solutions/software/skillabi' },
}

export const LIMITS = [
  'It reads English software-role texts only.',
  'The taxonomy is small, so some skills are not recognised.',
  'An outcome in a syllabus does not prove that students learned it.',
  'The AI model can miss matches and suggest wrong ones.',
  'Sample jobs do not represent the market.',
]

export const LAW_TEXT = "Bangladesh's Personal Data Protection Act 2026 (Act No. 63 of 2026) establishes the applicable data-protection framework. Most provisions are deemed effective from 6 November 2025, while specified provisions have deferred commencement. Rules and implementation details may require further government action. This demo makes no compliance claim. Obtain legal review before processing real student or institutional data."

export const PLANNED = ['Single sign-on', 'Role checks on a server', 'Row-level isolation by institution', 'Append-only audit log', 'Backups']

export const DATA_MODEL: [name: string, fields: string, parent: string][] = [
  ['Institution', 'id, name', 'None'],
  ['Programme', 'id, name, text', 'Institution'],
  ['Course', 'id, code, title', 'Programme'],
  ['CLO', 'id, courseId, text', 'Course'],
  ['Job', 'id, employer, title, text', 'Institution'],
  ['Skill', 'id, name, category, aliases, description', 'None'],
  ['Evidence', 'skillId, sourceId, sentence, verb, depth, ruleId', 'CLO or Job, and Skill'],
  ['Match', 'skillId, cloId, similarity, status, decidedBy, decidedAt', 'CLO and Skill'],
  ['Student', 'id, alias, ratings', 'Programme'],
  ['AuditEvent', 'time, role, action, engine, input, result', 'Workspace'],
]

export interface Year { year: string; institutions: number; price: number; employers: number; fee: number }
/** Assumptions behind the projection. Revenue is calculated from them. */
export const YEARS: Year[] = [
  { year: 'Year 1', institutions: 10, price: 3_000, employers: 20, fee: 500 },
  { year: 'Year 2', institutions: 80, price: 5_000, employers: 200, fee: 1_000 },
  { year: 'Year 3', institutions: 400, price: 9_000, employers: 1_200, fee: 2_000 },
  { year: 'Year 4', institutions: 1_300, price: 15_000, employers: 4_000, fee: 3_500 },
  { year: 'Year 5', institutions: 3_000, price: 20_000, employers: 8_000, fee: 5_000 },
]
export const CAUTIOUS: Year = { year: 'Year 5, cautious', institutions: 600, price: 20_000, employers: 1_600, fee: 5_000 }
export const revenue = (y: Year) => y.institutions * y.price + y.employers * y.fee
export const money = (n: number) => (n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(n % 1_000_000 ? 1 : 0)}M` : `$${n.toLocaleString('en-US')}`)

export const publicUrl = (path = '/') => `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, '')}${path}`
