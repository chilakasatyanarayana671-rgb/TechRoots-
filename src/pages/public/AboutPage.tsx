import PageHero from '../../components/PageHero'

export default function AboutPage() {
  return <>
    <PageHero eyebrow="About TechRoots" title="Education that builds confidence through making">A free, practical outreach initiative designed to introduce government school students to the technologies shaping our world.</PageHero>
    <section className="section"><div className="container split"><div><span className="eyebrow">Our story</span><h2>Access creates possibility.</h2></div><div><p>TechRoots brings structured, approachable engineering sessions to Zilla Parishad High School students in Andhra Pradesh. Our programme combines clear explanations with safe, supervised hands-on activities.</p><p>Content is editable as the initiative grows, and no completed achievements or partnerships are presented until they are real and verified.</p></div></div></section>
    <section className="section soft"><div className="container three-grid">
      {[['Vision','Students see technology as understandable, useful and open to their ideas.'],['Mission','Make practical STEM education accessible through completely free workshops.'],['Values','Accessibility, safety, curiosity, inclusivity and responsible use of technology.']].map(([title,text]) => <article className="info-card" key={title}><h3>{title}</h3><p>{text}</p></article>)}
    </div></section>
  </>
}
