import PageHero from '../../components/PageHero'
import { Users } from 'lucide-react'

export default function TeamPage() {
  return <>
    <PageHero eyebrow="Our Team" title="A team built around learning">Published team profiles will appear here once names and roles are confirmed.</PageHero>
    <section className="section"><div className="container empty-state"><Users /><h2>Team profiles coming soon</h2><p>No invented names or affiliations are shown. Approved public profiles can be managed securely through the admin portal.</p></div></section>
  </>
}
