import type { Change, Depth, Institution, Job, Programme, Student } from '../engine/types'

/** Everything in this file is fictional sample data. */
export const INSTITUTION: Institution = { id: 'sample-university', name: 'Sample University' }

const CSE = `CSE101 Structured Programming: Write C programs using functions, arrays and pointers.
CSE201 Data Structures: Implement linked lists, trees and graphs as data structures.
CSE205 Object-Oriented Programming: Design class hierarchies using object-oriented programming.
CSE301 Database Systems: Design relational schemas and write SQL queries with joins.
CSE305 Web Engineering: Build server endpoints that exchange JSON data over HTTP.
CSE311 Software Engineering: Describe the purpose of software testing. | Explain how Git supports version control.
CSE399 Professional Skills: Present a technical report to an audience of peers.
CSE499 Capstone Project: Collaborate in a team to deliver a software project.`

const SWE = `SWE101 Programming Fundamentals: Write Python programs that read, clean and store data.
SWE203 Software Requirements: Develop software requirements from stakeholder interviews.
SWE207 Web Technologies: Build responsive pages with HTML, CSS and JavaScript.
SWE301 Software Quality Assurance: Design test cases for a given feature. | Apply unit testing to an existing code base.
SWE305 Database Applications: Write SQL queries for reporting.
SWE309 Software Project Management: Explain agile planning and estimation.
SWE315 DevOps Foundations: Describe continuous integration and Docker containers.
SWE499 Industry Project: Collaborate in a team using Git and code reviews.`

export const PROGRAMMES: Programme[] = [
  { id: 'cse', institutionId: INSTITUTION.id, name: 'Computer Science and Engineering', text: CSE },
  { id: 'swe', institutionId: INSTITUTION.id, name: 'Software Engineering', text: SWE },
]

const job = (id: string, title: string, employer: string, required: string, preferred: string): Job =>
  ({ id, institutionId: INSTITUTION.id, employer, title, text: `Required: ${required}.\nPreferred: ${preferred}.` })

export const JOBS: Job[] = [
  job('backend', 'Junior Backend Developer', 'Sample Soft Ltd', 'programming; data structures; object-oriented programming; SQL databases; Git version control; software testing; REST APIs; Docker containers', 'teamwork; communication; CI/CD; cloud services such as AWS'),
  job('frontend', 'Junior Frontend Developer', 'Example Pixel Studio', 'JavaScript; HTML and CSS; React; responsive design; Git version control', 'REST APIs; software testing; web accessibility; teamwork'),
  job('data-analyst', 'Junior Data Analyst', 'Demo Insights Ltd', 'SQL databases; Python; data visualisation; statistics; communication', 'spreadsheets; machine learning; teamwork'),
  job('qa', 'Junior QA Engineer', 'Test Case Technologies', 'software testing; test cases; bug tracking; SQL databases; communication', 'test automation; REST APIs; CI/CD; agile methods'),
  job('devops', 'Junior DevOps Engineer', 'Placeholder Cloud Services', 'Linux; Docker containers; CI/CD; cloud services such as AWS; Git version control', 'Kubernetes; monitoring; Python; computer networking'),
]

export const SAMPLE_CHANGES: Change[] = [
  { id: 'C1', kind: 'add-outcome', courseCode: 'CSE311', text: 'Test programs with automated unit tests' },
  { id: 'C2', kind: 'add-outcome', courseCode: 'CSE499', text: 'Deploy the project in Docker containers' },
  { id: 'C3', kind: 'add-outcome', courseCode: 'CSE499', text: 'Build a CI/CD pipeline for the project' },
]

// Self-ratings, one digit per skill in RATED order: 0 = 0, 1 = 0.5, 2 = 1.
const RATED = ['programming', 'data-structures', 'oop', 'sql', 'version-control', 'testing', 'rest-apis', 'containerisation', 'teamwork', 'communication', 'cicd', 'cloud', 'javascript', 'html-css', 'react', 'responsive-design', 'accessibility', 'python', 'data-visualisation', 'statistics', 'spreadsheets', 'machine-learning', 'test-planning', 'bug-tracking', 'test-automation', 'agile', 'linux', 'kubernetes', 'monitoring', 'networking']
const ROWS = [
  '222110002100110000100010000010001', '211221110210121110110110000110010', '122200002110000000221221000000001',
  '221120112200222211100000010110000', '211111001200110000110110211101000', '222221221211100000110000100122111',
  '111100002211221110010010010100000', '121210002200000000211121110100000', '211121102211111000110010221211000',
  '222211110111110000210110000021011', '110100001210120110000020100010000', '221221122111221110110011110111100',
]
export const STUDENTS: Student[] = ROWS.map((r, i) => ({
  id: `student-${String(i + 1).padStart(2, '0')}`, programmeId: i < 6 ? 'cse' : 'swe', alias: `Student ${String(i + 1).padStart(2, '0')}`,
  ratings: Object.fromEntries(RATED.map((s, k) => [s, (Number(r[k]) / 2) as Depth])),
}))

/** Fictional graduate outcomes, shown on the department page as sample data only. */
export const OUTCOMES: Record<string, { cohort: string; graduates: number; software: number; other: number; searching: number }[]> = {
  cse: [{ cohort: 'Sample cohort A', graduates: 60, software: 27, other: 15, searching: 18 }, { cohort: 'Sample cohort B', graduates: 64, software: 31, other: 16, searching: 17 }],
  swe: [{ cohort: 'Sample cohort A', graduates: 40, software: 19, other: 9, searching: 12 }, { cohort: 'Sample cohort B', graduates: 45, software: 23, other: 10, searching: 12 }],
}
