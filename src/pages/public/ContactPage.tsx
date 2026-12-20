import { useState } from 'react'
import PageHero from '../../components/PageHero'
import { getSupabaseClient } from '../../lib/supabase'

export default function ContactPage() {
  const [sent,setSent]=useState(false)
  const [error,setError]=useState('')
  const [submitting,setSubmitting]=useState(false)
  const submit=async(event: React.FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    setError('');setSubmitting(true)
    try {
      const supabase=await getSupabaseClient()
      if(!supabase){setError('Supabase is not configured. Your request was not submitted.');return}
      const {error:insertError}=await supabase.from('school_requests').insert({
        school_name: form.get('schoolName'), udise_code: form.get('udise'),
        district: form.get('district'), mandal: form.get('mandal'),
        contact_person: form.get('contactPerson'), contact_number: form.get('phone'),
        email: form.get('email'), expected_student_count: Number(form.get('students') || 0),
        preferred_date: form.get('date'), message: form.get('message'),
      })
      if(insertError){setError(`Your request was not submitted: ${insertError.message}`);return}
      setSent(true)
    } catch (failure) {
      setError(`Your request was not submitted: ${failure instanceof Error?failure.message:'A network error occurred.'}`)
    } finally {
      setSubmitting(false)
    }
  }
  return <>
    <PageHero eyebrow="Contact Us" title="Request a free school workshop">Share the school's details and our coordinators will review the request privately.</PageHero>
    <section className="section"><div className="container form-container">
      {sent ? <div className="success-box"><h2>Request submitted</h2><p>Thank you. Your enquiry has been recorded for review.</p></div> :
      <form className="application-form" onSubmit={submit}>
        {error&&<p className="field-error" role="alert">{error}</p>}
        <div className="form-grid">
          <label>School name<input name="schoolName" required /></label><label>UDISE code<input name="udise" /></label>
          <label>District<input name="district" required /></label><label>Mandal<input name="mandal" /></label>
          <label>Contact person<input name="contactPerson" required /></label><label>Contact number<input name="phone" required /></label>
          <label>Email<input type="email" name="email" /></label><label>Expected student count<input type="number" name="students" min="1" /></label>
          <label>Preferred date<input type="date" name="date" /></label>
        </div><label>Message<textarea name="message" rows={5} /></label>
        <button className="button" disabled={submitting}>{submitting?'Submitting…':'Submit workshop request'}</button>
      </form>}
    </div></section>
  </>
}
