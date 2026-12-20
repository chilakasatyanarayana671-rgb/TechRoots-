import PageHero from '../../components/PageHero'
import { CalendarDays } from 'lucide-react'

export default function SchedulePage() {
  return <>
    <PageHero eyebrow="Workshop Schedule" title="Upcoming programme calendar">All workshop dates and assigned trainers are shown in Asia/Kolkata time.</PageHero>
    <section className="section"><div className="container empty-state"><CalendarDays /><h2>No workshops scheduled yet</h2><p>Confirmed dates will be published after permissions and trainer availability are verified.</p></div></section>
  </>
}
