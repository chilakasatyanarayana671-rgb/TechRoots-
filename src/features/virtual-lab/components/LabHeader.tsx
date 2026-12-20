import { Link } from 'react-router-dom'
import '../lab.css'
import { LabLanguageToggle, useLabLanguage } from './language'

export default function LabHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  const {translate}=useLabLanguage()
  return <section className="lab-page-hero"><div className="container">
    <Link className="lab-back" to="/virtual-lab">← Virtual Lab</Link>
    <div className="lab-title-row"><span className="eyebrow light">{eyebrow}</span><LabLanguageToggle/></div>
    <h1>{translate(title)}</h1>
    <p>{translate(description)}</p>
  </div></section>
}
