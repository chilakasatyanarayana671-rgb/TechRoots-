import PageHero from '../../components/PageHero'
import { BookOpen, Download } from 'lucide-react'

const resources = [
  ['Basic Electronics', 'Start with safe circuits and component fundamentals'],
  ['Embedded Systems', 'Understand controllers, code and hardware interaction'],
  ['Arduino & ESP32', 'Explore practical microcontroller projects'],
  ['Sensors and Robotics', 'Learn sensing, movement and feedback'],
]
export default function ResourcesPage() {
  return <>
    <PageHero eyebrow="Learning Resources" title="Free resources for curious minds">A library of explanations and activities designed for simple, practical learning.</PageHero>
    <section className="section"><div className="container resource-grid">{resources.map(([title,text]) => <article className="resource-card" key={title}><BookOpen /><h3>{title}</h3><p>{text}</p><button disabled aria-label={`${title} resources unavailable`}><Download /> Available after upload</button></article>)}</div></section>
  </>
}
