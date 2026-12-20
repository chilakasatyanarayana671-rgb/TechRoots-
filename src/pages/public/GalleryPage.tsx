import PageHero from '../../components/PageHero'
import { ImageOff } from 'lucide-react'

export default function GalleryPage() {
  return <>
    <PageHero eyebrow="Gallery" title="Workshop moments">Only approved, authorized images and videos should appear publicly.</PageHero>
    <section className="section"><div className="container empty-state"><ImageOff /><h2>No media published yet</h2><p>Approved workshop photographs will appear here after authorization and review.</p></div></section>
  </>
}
