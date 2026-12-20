import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import PageHero from '../../components/PageHero'
import { getSupabaseClient } from '../../lib/supabase'

const schema = z.object({
  fullName: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email'),
  phone: z.string().min(10, 'Enter a valid phone number'),
  qualification: z.string().min(2, 'Enter your qualification'),
  skills: z.string().min(2, 'Describe your skills'),
  district: z.string().min(2, 'Enter your district'),
  availability: z.string().min(2, 'Describe your availability'),
  motivation: z.string().min(20, 'Please add at least 20 characters'),
})
type FormValues = z.infer<typeof schema>

export default function FormsPage({ mode }: { mode: 'volunteer' }) {
  const [sent, setSent] = useState(false)
  const [submitError,setSubmitError]=useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<FormValues>({ resolver: zodResolver(schema) })
  const submit = async (values: FormValues) => {
    setSubmitError('')
    try {
      const supabase=await getSupabaseClient()
      if (!supabase){setSubmitError('Supabase is not configured. Your application was not submitted.');return}
      const {error}=await supabase.from('volunteer_applications').insert({ full_name: values.fullName, email: values.email, phone_number: values.phone, qualification: values.qualification, technical_skills: values.skills, district: values.district, availability: values.availability, motivation: values.motivation })
      if(error){setSubmitError(`Your application was not submitted: ${error.message}`);return}
      setSent(true)
      reset()
    } catch (error) {
      setSubmitError(`Your application was not submitted: ${error instanceof Error?error.message:'A network error occurred.'}`)
    }
  }
  return <>
    <PageHero eyebrow={mode === 'volunteer' ? 'Volunteer' : 'Participate'} title="Become part of a free learning movement">Tell us how you would like to contribute. Applications are reviewed by authorized coordinators.</PageHero>
    <section className="section"><div className="container form-container">
      {sent ? <div className="success-box"><h2>Application received</h2><p>Thank you for offering to contribute. Your details will be reviewed privately.</p><button className="button button-secondary" onClick={() => setSent(false)}>Submit another response</button></div> :
      <form onSubmit={handleSubmit(submit)} className="application-form">
        {submitError&&<p className="field-error" role="alert">{submitError}</p>}
        <div className="form-grid">
          {([
            ['fullName','Full name','text'],['email','Email','email'],['phone','Phone number','tel'],['qualification','Qualification','text'],['skills','Technical skills','text'],['district','District','text'],['availability','Availability','text']
          ] as const).map(([name,label,type]) => <label key={name}>{label}<input type={type} {...register(name)} />{errors[name] && <small className="field-error">{errors[name]?.message}</small>}</label>)}
        </div>
        <label>Why would you like to volunteer?<textarea rows={5} {...register('motivation')} />{errors.motivation && <small className="field-error">{errors.motivation.message}</small>}</label>
        <button className="button" disabled={isSubmitting}>{isSubmitting ? 'Submitting…' : 'Submit application'}</button>
      </form>}
    </div></section>
  </>
}
