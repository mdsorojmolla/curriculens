import type { Skill } from './types'

type T = [id: string, name: string, aliases: string, description: string, project: string, cloAliases?: string]

// "cs:" marks a case-sensitive alias. Short names (C, C++, C#, Go, R, .NET) have their own patterns in match.ts.
const G: Record<string, T[]> = {
  'Programming languages': [
    ['programming', 'Programming', 'programming|computer programming|coding|software programming', 'writing computer programs to solve problems', 'a command-line tool that solves one everyday task', 'programs|computer programs'],
    ['c', 'C', '@c', 'systems programming in the C language', 'a small file-processing utility in C'],
    ['cpp', 'C++', '@cpp', 'programming with classes and templates in C++', 'a small simulation written in C++'],
    ['csharp', 'C#', '@csharp|csharp', 'building applications in the C# language', 'a small inventory application in C#'],
    ['java', 'Java', 'java', 'building applications in the Java language', 'a library-management application in Java'],
    ['python', 'Python', 'python', 'writing scripts and applications in Python', 'a script that cleans and summarises a messy file'],
    ['javascript', 'JavaScript', 'javascript|java script|ecmascript|cs:JS', 'programming web behaviour in JavaScript', 'an interactive quiz page in plain JavaScript'],
    ['typescript', 'TypeScript', 'typescript', 'writing typed JavaScript applications', 'a small typed task tracker'],
    ['go', 'Go', '@go|golang', 'building services in the Go language', 'a small URL shortener in Go'],
    ['r', 'R', '@r', 'statistical programming in R', 'a short statistical report in R'],
    ['php', 'PHP', 'php|laravel', 'server-side web programming in PHP', 'a simple contact-book site in PHP'],
    ['kotlin', 'Kotlin', 'kotlin', 'building applications in Kotlin', 'a small unit-converter app in Kotlin'],
  ],
  'Foundations': [
    ['data-structures', 'Data structures', 'data structures|data structure|linked lists|hash tables', 'organising data with lists, trees and maps', 'an autocomplete feature built on a tree you wrote yourself'],
    ['algorithms', 'Algorithms', 'algorithms|algorithm|algorithm design|time complexity', 'designing step-by-step methods and analysing their efficiency', 'a route finder with measured running times'],
    ['oop', 'Object-oriented programming', 'object oriented programming|object oriented design|cs:OOP|class hierarchies', 'structuring programs with classes and objects', 'a small billing system designed with classes'],
    ['operating-systems', 'Operating systems', 'operating systems|operating system', 'how processes, memory and files are managed by a computer', 'a mini process scheduler simulation'],
    ['networking', 'Computer networking', 'computer networks|computer networking|networking fundamentals|network protocols|tcp/ip', 'how computers communicate through network protocols', 'a chat program that uses sockets'],
    ['concurrency', 'Concurrency', 'concurrency|multithreading|multi threading|parallel programming', 'running multiple threads or tasks at the same time', 'a download manager that runs several tasks at once'],
    ['design-patterns', 'Design patterns', 'design patterns|design pattern', 'reusable solutions to common software design problems', 'a refactored project that applies three patterns'],
  ],
  'Web and mobile': [
    ['frontend', 'Frontend development', 'frontend development|front end development|frontend|front end|user interfaces', 'building interactive user interfaces for the web', 'an accessible course-registration form'],
    ['html-css', 'HTML and CSS', 'html and css|html/css|html|css|html5|css3', 'structuring and styling web pages', 'a responsive department landing page'],
    ['responsive-design', 'Responsive design', 'responsive design|responsive web design|responsive layouts|responsive pages', 'making web pages work on every screen size', 'an existing page rebuilt to work on a phone'],
    ['react', 'React', 'cs:React|react.js|reactjs', 'building user interfaces with React components', 'a React dashboard for one public dataset'],
    ['angular', 'Angular', 'cs:Angular|angularjs', 'building web applications with Angular', 'a small Angular booking screen'],
    ['nodejs', 'Node.js', 'node.js|nodejs|node js|express.js', 'running JavaScript on the server', 'a small notes server in Node.js'],
    ['dotnet', '.NET', '@dotnet|asp.net|dotnet', 'building applications on the .NET platform', 'a small web application on .NET'],
    ['backend', 'Backend development', 'backend development|back end development|server side development', 'building the server side of applications', 'a server for a small event-booking system'],
    ['rest-apis', 'REST APIs', 'rest apis|rest api|restful apis|restful api|restful services|restful web services|restful|cs:REST', 'designing HTTP endpoints for services to exchange data', 'a documented REST API for a library catalogue'],
    ['graphql', 'GraphQL', 'graphql', 'querying application data through a typed schema', 'a GraphQL layer over a small dataset'],
    ['mobile', 'Mobile development', 'mobile development|mobile app development|android development|ios development|android|cs:iOS|flutter|react native', 'building Android or iOS apps', 'a mobile app for class reminders'],
    ['accessibility', 'Web accessibility', 'web accessibility|accessibility|wcag', 'making software usable by people with disabilities', 'an accessibility review of one public page with fixes'],
  ],
  'Data and AI': [
    ['sql', 'SQL and databases', 'sql databases|sql database|sql queries|relational databases|relational database|relational schemas|databases|database|sql|mysql|postgresql|postgres', 'designing relational tables and querying data with SQL', 'a normalised database for a clinic with ten useful queries'],
    ['nosql', 'NoSQL databases', 'nosql databases|nosql|mongodb|redis', 'storing data in document and key-value databases', 'a product catalogue in a document database'],
    ['data-analysis', 'Data analysis', 'data analysis|data analytics|exploratory data analysis', 'finding patterns and answers in data', 'an analysis of one open dataset with written findings'],
    ['data-visualisation', 'Data visualisation', 'data visualisation|data visualization|power bi|tableau|dashboards|dashboard', 'presenting data with charts and dashboards', 'a one-page dashboard for a department head'],
    ['statistics', 'Statistics', 'statistics|statistical analysis|hypothesis testing', 'summarising data and testing hypotheses', 'a survey analysis with a justified test'],
    ['spreadsheets', 'Spreadsheets', 'spreadsheets|spreadsheet|microsoft excel|ms excel|cs:Excel', 'analysing data in spreadsheets', 'a budget workbook with checks and a summary sheet'],
    ['machine-learning', 'Machine learning', 'machine learning', 'training and evaluating predictive models', 'a classifier with an honest error analysis'],
    ['data-engineering', 'Data pipelines', 'data pipelines|data pipeline|data engineering|cs:ETL', 'moving and transforming data between systems', 'a scheduled pipeline that loads one open dataset'],
  ],
  'Quality and testing': [
    ['testing', 'Software testing', 'software testing|automated unit tests|automated tests|unit tests|unit testing|integration testing|manual testing|regression testing', 'writing tests to verify that software works correctly', 'a full unit-test suite for an earlier course project'],
    ['test-automation', 'Test automation', 'test automation|automated testing|selenium|cypress|playwright', 'running user-interface and system tests automatically', 'an automated browser test of a login and search flow'],
    ['test-planning', 'Test planning', 'test planning|test plans|test plan|test cases|test case', 'designing test cases and planning test coverage', 'a test plan with traceable cases for one feature'],
    ['bug-tracking', 'Defect tracking', 'bug tracking|defect tracking|bug reports|bug reporting|jira', 'reporting and following software defects', 'twenty clear defect reports for an open application'],
    ['debugging', 'Debugging', 'debugging|troubleshooting', 'finding and fixing the causes of software faults', 'a written diagnosis and fix of five real faults'],
    ['code-review', 'Code review', 'code reviews|code review|peer review of code', 'checking code written by others for problems', 'a review log for two classmates\' projects'],
  ],
  'Cloud and operations': [
    ['containerisation', 'Containerisation', 'docker containers|docker container|docker|containerisation|containerization|software containers', 'packaging applications with their dependencies to run consistently anywhere', 'an earlier project packaged in a container with setup notes'],
    ['kubernetes', 'Kubernetes', 'kubernetes|cs:K8s|k8s', 'orchestrating containers across a cluster', 'a two-service application running on a local cluster'],
    ['cicd', 'CI/CD', 'ci/cd pipelines|ci/cd pipeline|ci/cd|ci cd|continuous integration|continuous delivery|continuous deployment|github actions|jenkins', 'automating build, test and deployment pipelines', 'a pipeline that tests and deploys a small application'],
    ['cloud', 'Cloud computing', 'cloud services|cloud computing|cloud platforms|cloud infrastructure|cloud|amazon web services|cs:AWS|aws|microsoft azure|azure|google cloud|gcp', 'deploying and running services on AWS, Azure or Google Cloud', 'a small application deployed on a free cloud tier'],
    ['linux', 'Linux', 'linux|unix|shell scripting|bash scripting|bash', 'using Linux systems and the command line', 'a set of shell scripts that automate a server setup'],
    ['iac', 'Infrastructure as code', 'infrastructure as code|terraform|ansible', 'defining servers and networks in versioned files', 'a repeatable server setup defined in code'],
    ['monitoring', 'Monitoring', 'monitoring|observability|grafana|prometheus', 'observing production systems with logs, metrics and alerts', 'a health dashboard with one useful alert'],
  ],
  'Security': [
    ['cybersecurity', 'Cybersecurity', 'cybersecurity|cyber security|information security|application security|network security|web security', 'protecting systems from attacks and vulnerabilities', 'a security review of your own web project'],
    ['auth', 'Authentication', 'authentication|authorisation|authorization|oauth', 'confirming who a user is and what they may do', 'a login flow with roles and tests'],
    ['cryptography', 'Cryptography', 'cryptography|encryption', 'protecting information with mathematical methods', 'a file-encryption tool using a trusted library'],
  ],
  'Professional practice': [
    ['version-control', 'Version control', 'git version control|version control|git|github|gitlab', 'tracking and merging code changes with a team', 'a shared repository with branches, reviews and clear history'],
    ['teamwork', 'Teamwork', 'teamwork|team work|team player|work in a team|working in a team|collaboration skills', 'collaborating with others to deliver a project', 'a small project delivered with two classmates and a work log', 'team|teams'],
    ['communication', 'Communication', 'communication|communication skills|technical writing|presentation skills', 'presenting and explaining technical ideas to others', 'a five-minute recorded talk and a two-page report', 'technical report|technical reports'],
    ['agile', 'Agile methods', 'agile methods|agile development|agile|scrum|kanban', 'planning and delivering work in short cycles', 'a two-week sprint with a board and a retrospective'],
    ['requirements', 'Requirements analysis', 'requirements analysis|requirements gathering|requirement analysis|software requirements', 'collecting and documenting user needs', 'a requirements document based on three interviews'],
    ['project-management', 'Project management', 'project management|project planning', 'planning tasks, time and risks for a project', 'a project plan with milestones and a risk list'],
    ['documentation', 'Technical documentation', 'technical documentation|api documentation|software documentation', 'writing clear guides for software', 'a setup and user guide tested by a classmate'],
    ['ui-design', 'UI and UX design', 'ui/ux|ui/ux design|ux design|ui design|user experience|figma|wireframes', 'planning how people use and see an interface', 'a tested prototype for one student service'],
  ],
}

export const SKILLS: Skill[] = Object.entries(G).flatMap(([category, list]) =>
  list.map(([id, name, aliases, description, project, clo]) => ({
    id, name, category, description, project,
    aliases: aliases.split('|'),
    ...(clo ? { cloAliases: clo.split('|') } : {}),
  })))

export const CATEGORIES = Object.keys(G)
const byId = new Map(SKILLS.map((s) => [s.id, s]))
export const skillById = (id: string): Skill | undefined => byId.get(id)
export const skillName = (id: string): string => byId.get(id)?.name ?? id
/** The text Agent B embeds for a skill. */
export const skillPrompt = (s: Skill): string => `${s.name}: ${s.description}`

/** Aliases as shown to people: internal markers removed. */
const SPECIAL: Record<string, string> = { '@c': 'C', '@cpp': 'C++', '@csharp': 'C#', '@go': 'Go', '@r': 'R', '@dotnet': '.NET' }
export const displayAlias = (a: string): string => SPECIAL[a] ?? a.replace(/^cs:/, '')
