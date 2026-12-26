import type { Rule } from './types'

/** The ten domain rules, stored as records. The functions in this folder implement them once. */
export const RULES: Rule[] = [
  { id: 'R1', title: 'Unit of evidence', text: 'One CLO sentence with its course code and its own ID. A course title is not evidence, and two outcomes are never joined.' },
  { id: 'R2', title: 'Depth', text: 'The first Bloom verb in the CLO sets the depth. Remember or Understand is Introduced (0.5). Apply, Analyse, Evaluate or Create is Practised (1). No known verb is Introduced.' },
  { id: 'R3', title: 'Missing and duplicates', text: 'No CLO evidence is Missing (0). When several CLOs match, the deepest is used. Exact duplicates count once.' },
  { id: 'R4', title: 'Job weight', text: 'Required weighs 2 and preferred weighs 1. A heading applies until the next heading, and wording beside a skill overrides it. Unstated is treated as required and shown as an assumption. A skill listed twice counts once, and required wins.' },
  { id: 'R5', title: 'Alignment score', text: 'Sum of weight x depth, divided by the sum of weight, x 100, rounded to a whole number.' },
  { id: 'R6', title: 'Human approval of AI', text: 'An AI suggestion never changes a score until a person accepts it. Accepted counts as Introduced, is stored apart from rule evidence and lapses if that CLO text changes.' },
  { id: 'R7', title: 'Negation', text: 'A negated skill is not a requirement. Negation covers only its own clause. "Not only" is not negation.' },
  { id: 'R8', title: 'No recognised skills', text: 'If no known skill is found, the app says so and gives no score.' },
  { id: 'R9', title: 'Change type', text: 'Changing a single outcome inside an existing course is minor. Adding or removing a course is major. The university\'s own policy decides approval.' },
  { id: 'R10', title: 'Student readiness', text: 'R5 applied to the student\'s own rating per skill (0, 0.5 or 1). It is self-reported and is never a hiring prediction.' },
]
