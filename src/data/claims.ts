export type ClaimType = 'Rule-based' | 'AI model' | 'Calculation'
export interface Claim { id: string; title: string; path: string; type: ClaimType; steps: string; expected: string }

/** The published feature claims. Their status comes from the last real test, never from this file. */
export const CLAIMS: Claim[] = [
  { id: 'F1', title: 'Curriculum extraction', path: '/app/?demo=f1', type: 'Rule-based', steps: 'Click Analyse on the sample CSE curriculum', expected: 'Skills with course code, CLO sentence, Bloom verb and depth' },
  { id: 'F2', title: 'Job extraction', path: '/app/?demo=f2', type: 'Rule-based', steps: 'Paste a job description or use the sample', expected: 'Skills split into required and preferred with source sentences' },
  { id: 'F3', title: 'Explainable score', path: '/app/?demo=f3', type: 'Calculation', steps: 'Open "How was this calculated?"', expected: '60 for the sample, with every weight, depth and rule ID' },
  { id: 'F4', title: 'Two-sided evidence', path: '/app/?demo=f4', type: 'Rule-based', steps: 'Select "Software testing"', expected: 'The job sentence beside the CLO sentence, and why it is only Introduced' },
  { id: 'F5', title: 'Curriculum change simulator', path: '/app/?demo=f5', type: 'Calculation', steps: 'Apply the three suggested outcome changes', expected: 'Score 60 to 80, changed skills, change type and Undo' },
  { id: 'F6', title: 'AI match with human approval', path: '/app/?demo=f6', type: 'AI model', steps: 'Click "Find hidden matches", then Accept on REST APIs', expected: 'The AI-suggested CLO with its similarity, and score 60 to 65 only after Accept' },
  { id: 'F7', title: 'Student plan', path: '/demo-user/?demo=f7', type: 'Calculation', steps: 'Choose a sample student and target job', expected: 'Self-reported readiness, top gaps and a 4-week plan with one project per main gap' },
  { id: 'F8', title: 'Department overview', path: '/demo-admin/?demo=f8', type: 'Calculation', steps: 'Switch programme', expected: 'Alignment by job, most common gaps and sample student readiness' },
  { id: 'F9', title: 'Audit trail', path: '/audit/?demo=f9', type: 'Rule-based', steps: 'Click "Run a sample action"', expected: 'A new entry with time, role, action, rule or model, input summary and result' },
  { id: 'F10', title: 'Export and delete', path: '/admin/?demo=f10', type: 'Rule-based', steps: 'Click Export, then Delete my data', expected: 'A JSON download, then an empty workspace with a "Load sample" button' },
]
