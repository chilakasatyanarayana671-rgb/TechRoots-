import PageHero from '../../components/PageHero'
import { targetSchools } from '../../data/content'

export default function SchoolsPage() {
  return <>
    <PageHero eyebrow="Our Schools" title="Five-school programme">Real school identities and locations should be added only after confirmation and authorization.</PageHero>
    <section className="section"><div className="container school-grid">{targetSchools.map((school, index) => <article className="school-card" key={school.id}><span className="school-index">0{index + 1}</span><h3>{school.name}</h3><p>{school.district}</p><span className="status">{school.status}</span></article>)}</div></section>
  </>
}
