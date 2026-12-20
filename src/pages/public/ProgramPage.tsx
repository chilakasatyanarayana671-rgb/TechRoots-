import PageHero from '../../components/PageHero'
import { curriculum } from '../../data/content'

export default function ProgramPage() {
  return <>
    <PageHero eyebrow="Our Program" title="One focused day. Two hundred forty minutes of discovery.">A standard four-hour curriculum for Classes 8, 9 and 10, taught in Telugu and simple English.</PageHero>
    <section className="section"><div className="container"><div className="timeline">{curriculum.map(([title,duration], index) => <article key={title}><div className="timeline-time">{duration} min</div><div className="timeline-dot">{index + 1}</div><div><h3>{title}</h3><p>{index === 0 ? 'Welcome, student interaction and session framing.' : index === 9 ? 'Knowledge check, feedback and next steps.' : 'Interactive instruction and practical learning.'}</p></div></article>)}</div></div></section>
  </>
}
