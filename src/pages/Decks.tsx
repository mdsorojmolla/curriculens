import { Link } from 'react-router-dom'
import { Deck } from '../components/Deck'
import { Ext } from '../components/Doc'
import { Meter, SampleTag, Scroll } from '../components/ui'
import { CAUTIOUS, FOUNDER, MESSAGE, money, revenue, SOURCES, YEARS, type Year } from '../data/facts'
import { JOBS, PROGRAMMES, SAMPLE_CHANGES } from '../data/sample'
import { analyse, describeSkills } from '../engine/analyse'
import { simulate } from '../engine/simulate'

const UL = ({ items }: { items: React.ReactNode[] }) => <ul className="list-disc space-y-2 pl-6">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
const P = () => <SampleTag>Projection</SampleTag>

export function Presentation() {
  const a = analyse(PROGRAMMES[0], JOBS[0])
  const s = simulate(PROGRAMMES[0], JOBS[0], [], SAMPLE_CHANGES)
  const missing = a.rows.filter((r) => r.status === 'Missing').map((r) => r.skillId)
  const testing = a.rows.find((r) => r.skillId === 'testing')!
  return <Deck name="Presentation" slides={[
    { title: MESSAGE, body: <><p>CurricuLens helps a university department compare its course outcomes with employer needs, sentence by sentence.</p><p className="text-slate-600">{FOUNDER}</p></> },
    { title: 'A committee cannot easily check why a skill is called missing', body: <><UL items={['Course outcomes sit in syllabus files.', 'Employer needs sit in job posts, in different words.', 'Comparing them by hand is slow.']} /><p>The Labour Force Survey 2023 counted 906,000 unemployed graduates, up from 799,000 in 2022. Curriculum is only one part of that.</p><p className="text-sm">Source: <Ext href={SOURCES.lfs.url}>{SOURCES.lfs.label}</Ext></p></> },
    { title: 'Every result shows both sentences', body: <><p className="border-l-4 border-slate-300 pl-4">The job asks for <q>{testing.jobEvidence[0].matched}</q>.</p><p className="border-l-4 border-teal-600 pl-4">{testing.best!.sourceId} says <q>{testing.best!.sentence}</q></p><p>{testing.reason}</p></> },
    { title: `The sample curriculum scores ${a.score.value} of 100`, body: <><Meter value={a.score.value!} label="Sample score" /><p><SampleTag /> Calculated live: {a.score.earned} of {a.score.possible} weighted points for a junior backend job.</p><p>Missing: {describeSkills(missing)}.</p></> },
    { title: `Three outcome changes move it from ${a.score.value} to ${s.analysis.score.value}`, body: <><ol className="list-decimal space-y-2 pl-6">{s.steps.map((x) => <li key={x.change.id}>{x.change.courseCode}: <q>{x.change.text}</q> <span className="whitespace-nowrap text-slate-600">score {x.after}</span></li>)}</ol><p>Each is a minor change inside an existing course. The university's own policy decides approval.</p></> },
    { title: 'AI suggests, people decide', body: <><UL items={['Rules and arithmetic produce the score.', 'A small AI model looks for outcomes that teach a missing skill in other words.', 'Nothing it finds counts until a person accepts it, and every decision is logged.']} /><p><Link className="link" to="/app/">Open the workspace</Link> or <Link className="link" to="/features/">check the ten features</Link>.</p></> },
  ]} />
}

const YearRow = ({ y }: { y: Year }) => <tr className="tabular-nums"><td className="font-medium">{y.year}</td><td>{y.institutions.toLocaleString('en-US')} x ${y.price.toLocaleString('en-US')}</td><td>{y.employers.toLocaleString('en-US')} x ${y.fee.toLocaleString('en-US')}</td><td className="font-semibold">{money(revenue(y))}</td><td><P /></td></tr>

export function PitchDeck() {
  return <Deck name="Pitch deck" slides={[
    { title: MESSAGE, body: <><p>CurricuLens gives universities sentence-level evidence of the gap between their curriculum and employer needs.</p><p className="text-xl font-semibold text-slate-900">No customers or revenue today</p><p className="text-slate-600">{FOUNDER}</p></> },
    { title: 'Departments decide on curriculum without evidence they can check', body: <UL items={['Outcomes and job posts use different words, so comparison is slow manual work.', 'Committees see a list of missing skills without the reason behind it.', <>The Bangladeshi engineering accreditation manual asks for outcome mapping and industry involvement (<Ext href={SOURCES.baete.url}>BAETE</Ext>).</>, 'In a pilot we will measure hours to prepare a gap report, before and after. That baseline is not yet known.']} /> },
    { title: 'What we focus on, next to the alternatives', body: <><UL items={['Spreadsheets: familiar, but every comparison is done by hand.', <><Ext href={SOURCES.skillabi.url}>Lightcast Skillabi</Ext>: already offers programme-to-occupation alignment scores.</>, 'CurricuLens: outcome-level evidence, Bloom depth, a change simulator and the local committee workflow.']} /></> },
    { title: 'Universities pay, students use it free', body: <><UL items={[<>From US$3,000 per institution a year in Bangladesh. <P /></>, <>About US$600 per institution a year to serve, to be tested in pilots. <P /></>, 'Later, employers pay to publish skill needs and sponsor curriculum projects.']} /></> },
    { title: 'An ambitious path to US$100M in year five', body: <><Scroll label="Revenue projection"><table className="tbl min-w-[36rem] text-base"><thead><tr><th>Year</th><th>Institutions</th><th>Employers</th><th>Revenue</th><th /></tr></thead><tbody>{YEARS.map((y) => <YearRow key={y.year} y={y} />)}</tbody></table></Scroll><p className="text-base">Every price and customer count is an assumption. This case needs more programmes per customer, higher-price countries and reseller partners.</p></> },
    { title: 'A cautious case reaches one fifth of the customers', body: <><Scroll label="Cautious projection"><table className="tbl min-w-[36rem] text-base"><thead><tr><th>Case</th><th>Institutions</th><th>Employers</th><th>Revenue</th><th /></tr></thead><tbody><YearRow y={CAUTIOUS} /></tbody></table></Scroll><p>At 20% of the year-five customers, the same prices give {money(revenue(CAUTIOUS))}. <P /></p></> },
    { title: 'Dhaka first, then Bangladesh, then three countries', body: <><UL items={[<><strong>Dhaka:</strong> private-university CSE departments, priced in taka.</>, <><strong>Bangladesh:</strong> public universities, other disciplines, a Bangla interface and regional partners.</>, <><strong>Malaysia</strong> (English, Malay; ringgit), <strong>Indonesia</strong> (Indonesian; rupiah) and the <strong>UK</strong> (English; pounds).</>]} /><p>For each country: adapt the taxonomy, host data where local law accepts, and complete a privacy review first.</p></> },
    { title: 'Main risks, and the next step', body: <><UL items={['Slow buying: start with small pilots in one department.', 'Weak job data: show the source sentence, so a weak input is visible.', 'Trust: visible evidence, and a person approves every AI match.']} /><p>Next step: five free pilots in Dhaka, each with one real syllabus.</p><p><Link className="link" to="/app/">Open the live demo</Link></p></> },
  ]} />
}
