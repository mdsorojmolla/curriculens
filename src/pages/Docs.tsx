import { ArrowDown } from 'lucide-react'
import { Doc, Ext, Section } from '../components/Doc'
import { CopyButton, Notice, SampleTag, Scroll } from '../components/ui'
import { DATA_MODEL, FOUNDER, LAW_TEXT, MESSAGE, PLANNED, publicUrl, REPO, SOURCES } from '../data/facts'
import { MODEL, THRESHOLD } from '../engine/semantic'
import { RULES } from '../engine/rules'
import { CATEGORIES, SKILLS } from '../engine/taxonomy'
import prompt from '../content/master-prompt.md?raw'

export function DataPage() {
  return (
    <Doc title="Data" lead="CurricuLens keeps a small, linked set of records, so every result can be traced back to one sentence.">
      <Section title="Data model"><Scroll label="Data model"><table className="tbl min-w-[36rem]"><thead><tr><th>Record</th><th>Fields</th><th>Belongs to</th></tr></thead><tbody>{DATA_MODEL.map(([n, f, p]) => <tr key={n}><td className="font-medium">{n}</td><td>{f}</td><td>{p}</td></tr>)}</tbody></table></Scroll></Section>
      <Section title="Sample data">
        <p><SampleTag /> Every institution, employer, job, student and graduate outcome in this app is fictional. No real person, scraped job post or live market figure is used. Students appear only as "Student 01" to "Student 12".</p>
        <p>The taxonomy has {SKILLS.length} skills in {CATEGORIES.length} categories. It was written for this project and covers junior software roles.</p>
      </Section>
      <Section title="The ten rules"><Scroll label="Rules"><table className="tbl min-w-[36rem]"><tbody>{RULES.map((r) => <tr key={r.id}><td className="font-medium">{r.id}</td><td className="font-medium">{r.title}</td><td>{r.text}</td></tr>)}</tbody></table></Scroll></Section>
      <Section title="Outside sources"><ul className="list-disc space-y-1 pl-5"><li><Ext href={SOURCES.lfs.url}>{SOURCES.lfs.label}</Ext>: graduate unemployment figures on the home page.</li><li><Ext href={SOURCES.baete.url}>{SOURCES.baete.label}</Ext>: asks engineering programmes for course-to-programme outcome mapping and industry involvement in curriculum development. CurricuLens can help prepare evidence for that work. It does not decide accreditation.</li><li><Ext href={SOURCES.law.url}>{SOURCES.law.label}</Ext>: see the security page.</li></ul></Section>
      <Section title="Retention"><p>Demo data stays in this browser until the visitor deletes it on the admin page.</p><p>Proposed for production: consent before collection, deletion on request, and removal 12 months after graduation.</p></Section>
    </Doc>
  )
}

export function SecurityPage() {
  const roles: [string, string][] = [['Viewer', 'Reads everything, changes nothing'], ['Student', 'Reads, and edits self-ratings'], ['Curriculum Lead', 'Edits texts, and approves AI matches and curriculum changes'], ['Admin', 'Also manages, exports and deletes data']]
  return (
    <Doc title="Security, privacy and responsible AI" lead="Pasted text stays in the visitor's browser. There is no server, account, analytics or secret key in this demo.">
      <Section title="Built now"><ul className="list-disc space-y-1 pl-5">
        <li>A limit of 20,000 characters for each text box.</li>
        <li>Pasted text is treated as data and shown as plain text. It is never run as code or followed as an instruction.</li>
        <li>Every worker's output is checked for shape, quoted sentence, ID and number range before it is used.</li>
        <li>A person must accept each AI match and each curriculum change.</li>
        <li>No secrets, server, analytics or real personal data.</li>
      </ul></Section>
      <Section title="What leaves the browser"><p>Nothing you type is sent anywhere. When you ask for hidden matches or the AI quality check, the browser downloads the model from Hugging Face and its runtime from jsDelivr. Those two hosts, and the web host that serves this site from GitHub, can see your IP address, as any website can.</p></Section>
      <Section title="Roles"><Notice>The role switch is a demonstration, not real access control. Anyone can change it.</Notice><table className="tbl"><tbody>{roles.map(([r, d]) => <tr key={r}><td className="font-medium">{r}</td><td>{d}</td></tr>)}</tbody></table></Section>
      <Section title="Planned for production"><ul className="space-y-1">{PLANNED.map((p) => <li key={p}><SampleTag>Planned</SampleTag> {p}</li>)}</ul></Section>
      <Section title="Data protection law"><p>{LAW_TEXT}</p><p><Ext href={SOURCES.law.url}>Read the Act</Ext></p></Section>
      <Section title="Fairness"><p>CurricuLens uses no name, gender, age, address, religion or grade. It never ranks students for employers. Readiness is self-reported and is not a hiring prediction.</p></Section>
      <Section title="Delete and export"><p>On the admin page, Export saves the workspace, decisions and log as JSON. Delete removes every key that starts with "curriculens:" and the downloaded model cache named "transformers-cache". It touches nothing else, and leaves one marker so the sample does not reload by itself.</p></Section>
    </Doc>
  )
}

const Box = ({ title, children, ai }: { title: string; children: string; ai?: boolean }) => <div className={`rounded-lg border p-3 ${ai ? 'border-teal-700 bg-teal-50' : 'border-slate-300 bg-white'}`}><p className="font-semibold text-slate-900">{title}</p><p className="mt-1 text-slate-700">{children}</p></div>
const Down = ({ label }: { label: string }) => <p className="flex items-center justify-center gap-2 py-1.5 text-slate-600"><ArrowDown size={16} aria-hidden />{label}</p>

export function ArchitecturePage() {
  return (
    <Doc title="Architecture" lead="The whole product is a static website. Rules and arithmetic decide the score, and one small AI model only suggests.">
      <Section title="What is built">
        <figure className="rounded-xl border border-slate-200 bg-slate-100 p-4" aria-label="Diagram of the built system">
          <div className="grid gap-3 sm:grid-cols-2"><Box title="Curriculum text">Courses and outcomes, typed, pasted or sample</Box><Box title="Job text">Required and preferred skills</Box></div>
          <Down label="plain text" />
          <Box title="Agent A, Evidence Extractor (rules)">Finds skills, Bloom verbs, weights and negation, with the source sentence</Box>
          <Down label="checked evidence" />
          <div className="grid gap-3 sm:grid-cols-2"><Box title="Agent C, Gap Analyst (calculation)">Status for each skill and the score, rules R3 to R6</Box><Box title="Agent B, Semantic Matcher (AI model)" ai>Only for missing skills, only on request. A person accepts or rejects.</Box></div>
          <Down label="gaps" />
          <div className="grid gap-3 sm:grid-cols-3"><Box title="Workspace">Evidence and change simulator</Box><Box title="Agent D, Plan Writer (templates)">Four-week student plan</Box><Box title="Department view">Common gaps and next steps</Box></div>
          <Down label="saved" />
          <Box title="This browser's storage">Workspace, decisions and audit log. No server.</Box>
        </figure>
        <p>Stack: Vite, React, TypeScript and Tailwind CSS, hosted as static files. The AI model is {MODEL}, downloaded on request and run in the browser. The minimum similarity is {THRESHOLD}. If it cannot load within 90 seconds, the rule-based result stays valid.</p>
        <p>The same functions calculate the score on every page and in the unit tests.</p>
      </Section>
      <Section title="Planned for production">
        <figure className="rounded-xl border border-dashed border-slate-400 bg-white p-4" aria-label="Diagram of the planned production system">
          <p className="mb-3"><SampleTag>Planned, not built</SampleTag></p>
          <Box title="University sign-in">Single sign-on for staff and students</Box><Down label="signed-in request" />
          <Box title="Application server">Role checks for every request</Box><Down label="one institution at a time" />
          <div className="grid gap-3 sm:grid-cols-3"><Box title="Database">Row-level isolation by institution</Box><Box title="Audit log">Append-only</Box><Box title="Backups">Tested restore</Box></div>
        </figure>
      </Section>
    </Doc>
  )
}

export function PromptPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1>The build prompt</h1><p className="mt-2 text-slate-700">The complete prompt that Claude Code was given to build this product, word for word.</p></div><CopyButton text={prompt} label="Copy prompt" /></div>
      <pre className="mt-5 whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-white p-4 font-mono text-[13px] leading-relaxed text-slate-800" data-testid="prompt">{prompt}</pre>
    </div>
  )
}

export function LaunchPage() {
  const url = publicUrl('/')
  const post = `Course outcomes and job posts describe skills in different words, so departments struggle to see what their curriculum misses.

CurricuLens compares the two. It shows which employer skills a curriculum practises, only introduces or misses, with the exact sentence behind each result. A department can then test a change to its outcomes and see the effect before going to committee. Students can turn the same gaps into a four-week plan.

The demo uses fictional sample data and needs no sign-up: ${url}

If you teach or lead a CSE programme, I would like to test one real syllabus with you. Send me a message and tell me where it gets things wrong.`
  const links: [string, string][] = [['Home', '/'], ['Workspace', '/app/'], ['Features', '/features/'], ['Student demo', '/demo-user/'], ['Department demo', '/demo-admin/'], ['Administration', '/admin/'], ['Data', '/data/'], ['Security', '/security/'], ['Architecture', '/architecture/'], ['Presentation', '/presentation/'], ['Pitch deck', '/pitchdeck/'], ['Audit and tests', '/audit/'], ['Build prompt', '/prompt/'], ['Launch', '/launch/']]
  return (
    <Doc title={MESSAGE} lead="The launch plan for CurricuLens: one message, one post and a careful route to the first 100 customers." limits={null}>
      <Section title="Launch post"><div className="rounded-xl border border-slate-200 bg-white p-4"><p className="whitespace-pre-line break-words">{post}</p><div className="mt-4"><CopyButton text={post} label="Copy post" /></div></div></Section>
      <Section title="Channels"><ul className="list-disc space-y-1 pl-5"><li>Direct messages to CSE department heads</li><li>Faculty development workshops</li><li>LinkedIn</li><li>University programming clubs</li></ul></Section>
      <Section title="First 100 customers"><p>This is a plan. There are no customers today.</p><ol className="list-decimal space-y-1 pl-5"><li>Run 5 free pilots in Dhaka.</li><li>Publish 2 case studies, with permission.</li><li>Convert to 10 paying institutions.</li><li>Reach 40 through referrals.</li><li>Reach 100 through partners.</li></ol></Section>
      <Section title="What we plan to measure"><ul className="list-disc space-y-1 pl-5"><li>Demo opened</li><li>Analysis completed</li><li>Pilot requested</li></ul><p>The demo has no analytics today, so none of these is being collected.</p></Section>
      <Section title="Who built it"><p>{FOUNDER}</p></Section>
      <Section title="All public links"><ul className="grid gap-2 sm:grid-cols-2">{links.map(([t, p]) => <li key={p}><a className="link" href={publicUrl(p)}>{t}</a><span className="block break-all text-xs text-slate-600">{publicUrl(p)}</span></li>)}<li><Ext href={REPO}>Source code</Ext></li></ul></Section>
    </Doc>
  )
}
