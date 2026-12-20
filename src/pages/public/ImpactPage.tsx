import PageHero from '../../components/PageHero'
import { BarChart3 } from 'lucide-react'

export default function ImpactPage() {
  const stats = [['0','Schools completed'],['5','Target schools'],['0','Workshops conducted'],['0','Teaching hours completed'],['0','Students reached']]
  return <>
    <PageHero eyebrow="Our Impact" title="Progress measured honestly">Actual impact will be calculated from completed workshops and verified records.</PageHero>
    <section className="section"><div className="container"><div className="impact-stats">{stats.map(([value,label]) => <article key={label}><strong>{value}</strong><span>{label}</span></article>)}</div><div className="empty-chart"><BarChart3 /><h3>No completed activity yet</h3><p>Charts will populate automatically when workshops and attendance records are added.</p></div></div></section>
  </>
}
