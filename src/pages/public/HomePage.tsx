import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Activity, Bot, Cpu, Gauge, Radio, RotateCcw, Satellite, Zap } from 'lucide-react'
import { proposedProjects } from '../../data/content'
import { ConceptDemos } from '../../components/ConceptDemos'

const learn = [
  [Cpu, 'Electronics', 'Understand components, circuits and everyday devices.'],
  [Activity, 'Embedded Systems', 'Program controllers to sense and respond.'],
  [Radio, 'Sensors & Actuators', 'Turn physical signals into useful actions.'],
  [Bot, 'Robotics', 'Combine mechanics, electronics and code.'],
  [Gauge, 'Automation', 'Explore systems that work independently.'],
  [Satellite, 'Artificial Intelligence', 'Discover how machines learn patterns.'],
  [RotateCcw, 'Internet of Things', 'Connect devices and understand data.'],
] as const

export default function HomePage() {
  return (
    <div className="home-page">
      <section className="hero-section">
        <div className="container hero-grid">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <span className="eyebrow light">Free educational outreach · Andhra Pradesh</span>
            <h1>Inspiring Young Minds.<br /><span>Building Future Innovators.</span></h1>
            <p className="hero-lead">Bringing practical electronics, embedded systems and robotics education to government school students across Andhra Pradesh through completely free, hands-on workshops.</p>
            <div className="hero-actions"><Link className="button" to="/program">Explore Our Program</Link><Link className="button button-outline" to="/team">Meet Our Team</Link></div>
          </motion.div>
          <motion.div className="hero-visual" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }}>
            <div className="circuit-card sensor"><Radio /><span>Sensor</span><small>Collect</small></div>
            <div className="circuit-line" />
            <div className="circuit-card controller"><Cpu /><span>Controller</span><small>Think</small></div>
            <div className="circuit-line" />
            <div className="circuit-card actuator"><Zap /><span>Actuator</span><small>Act</small></div>
          </motion.div>
        </div>
        <div className="container stats-bar">
          <div><strong>100%</strong><span>Free initiative</span></div>
          <div><strong>5</strong><span>Target schools</span></div>
          <div><strong>4 hrs</strong><span>Per workshop</span></div>
          <div><strong>20 hrs</strong><span>Planned teaching</span></div>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div><span className="eyebrow">Our mission</span><h2>Practical technology should be accessible to every student.</h2></div>
          <div><p>TechRoots helps government school students move beyond theory through hands-on electronics and robotics. We reduce barriers to technology exposure and show how curiosity can become engineering and problem-solving.</p><Link className="text-link" to="/about">Learn about our initiative →</Link></div>
        </div>
      </section>

      <section className="section soft">
        <div className="container">
          <div className="section-heading"><span className="eyebrow">Learning journey</span><h2>What students will learn</h2></div>
          <div className="learning-grid">{learn.map(([Icon, title, text]) => <article className="learning-card" key={title}><Icon /><h3>{title}</h3><p>{text}</p></article>)}</div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading centered"><span className="eyebrow">Try it yourself</span><h2>Technology Around Us</h2><p>Change a control and see how everyday technology responds.</p></div>
          <ConceptDemos language="en" />
        </div>
      </section>

      <section className="section soft">
        <div className="container">
          <div className="section-heading"><span className="eyebrow">Project showcase</span><h2>Proposed demonstration models</h2><p>These are planned learning projects, not claims of completed demonstrations.</p></div>
          <div className="project-grid">{proposedProjects.slice(0, 4).map((project) => <article className="project-card" key={project.id}><span>{project.category}</span><Bot /><h3>{project.name}</h3><p>{project.description}</p><small>{project.difficulty}</small></article>)}</div>
          <div className="section-action"><Link className="button button-secondary" to="/projects">View all proposed projects</Link></div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-inner"><div><span className="eyebrow light">Join the initiative</span><h2>Help bring hands-on technology education to more classrooms.</h2></div><div className="hero-actions"><Link className="button" to="/contact">Request a Workshop</Link><Link className="button button-outline" to="/volunteer">Volunteer</Link></div></div>
      </section>
    </div>
  )
}
