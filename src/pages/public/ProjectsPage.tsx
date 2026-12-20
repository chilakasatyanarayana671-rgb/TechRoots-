import PageHero from '../../components/PageHero'
import { proposedProjects } from '../../data/content'

export default function ProjectsPage() {
  return <>
    <PageHero eyebrow="Technology and Projects" title="Proposed project library">Explore planned learning models. These proposals are not presented as completed demonstrations.</PageHero>
    <section className="section"><div className="container project-grid">{proposedProjects.map(project => <article className="project-card" key={project.id}><span>{project.category}</span><h3>{project.name}</h3><p>{project.description}</p><small>{project.difficulty}</small></article>)}</div></section>
  </>
}
