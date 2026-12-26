/** The small, builder-defined test set behind the "AI quality check" on /audit. No past results are stored. */
export const OUTCOMES: { id: string; text: string }[] = [
  'Write recursive functions and trace their execution in C.',
  'Implement linked lists, trees, graphs and hash tables.',
  'Analyse the time complexity of sorting and searching algorithms.',
  'Design normalised relational schemas and write SQL queries with joins.',
  'Understand processes, threads, scheduling and memory management.',
  'Explain the OSI model, TCP/IP and routing.',
  'Give an overview of checking that a program behaves as intended before release.',
  'Package an application so it runs the same way on any machine.',
  'Track changes to source code and merge work from several developers.',
  'Present a technical report to an audience of peers.',
  'Work in groups of four to deliver a semester project.',
  'Train classifiers and evaluate them on held-out data.',
  'Gather needs from stakeholders and write specifications.',
  'Build interactive web pages that respond to user input.',
].map((text, i) => ({ id: `T${i + 1}`, text }))

export const CASES: { skillId: string; expected: string | null }[] = [
  { skillId: 'testing', expected: 'T7' }, { skillId: 'containerisation', expected: 'T8' }, { skillId: 'version-control', expected: 'T9' },
  { skillId: 'communication', expected: 'T10' }, { skillId: 'teamwork', expected: 'T11' }, { skillId: 'machine-learning', expected: 'T12' },
  { skillId: 'requirements', expected: 'T13' }, { skillId: 'frontend', expected: 'T14' }, { skillId: 'data-structures', expected: 'T2' }, { skillId: 'concurrency', expected: 'T5' },
  ...['cloud', 'cicd', 'rest-apis', 'cybersecurity', 'mobile', 'data-visualisation', 'kubernetes', 'monitoring'].map((skillId) => ({ skillId, expected: null })),
]
