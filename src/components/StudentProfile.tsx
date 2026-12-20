import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Camera,
  Pencil,
  Check,
  School,
  Mail,
  BookOpen,
  Settings,
  GraduationCap,
  Users,
  UserRound,
  Trash2,
  ArrowRight,
} from 'lucide-react'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Profile } from './StudentAccount'
import './profile.css'

async function portrait(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const { naturalWidth: w, naturalHeight: h } = img
    const side = Math.min(w, h)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = Math.min(side, 320)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.86, 0.72, 0.52]) {
      const data = canvas.toDataURL('image/jpeg', quality)
      if (data.startsWith('data:image/jpeg;') && data.length <= 130000) return data
    }
    throw Error()
  } finally {
    URL.revokeObjectURL(url)
  }
}

type Props = {
  profile: Profile
  client: SupabaseClient
  te: boolean
  refresh: (c: SupabaseClient) => Promise<string>
}
export default function StudentProfile({ profile, client, te, refresh }: Props) {
  const t = (a: string, b: string) => (te ? b : a)
  const [saved, setSaved] = useState(profile),
    [draft, setDraft] = useState(profile)
  const [editing, edit] = useState(false),
    [busy, setBusy] = useState(false)
  const [photo, setPhoto] = useState<string | null>(null),
    [preview, setPreview] = useState<string | null>(null)
  const [loading, load] = useState(true),
    [retry, again] = useState(0),
    [failed, fail] = useState(false)
  const [error, warn] = useState(''),
    [notice, say] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  const id = profile.user_id
  useEffect(() => {
    setSaved(profile)
  }, [profile])
  useEffect(() => {
    let active = true
    load(true)
    fail(false)
    void (async () => {
      try {
        const r = await client.rpc('portal_my_photo', { student_id: id })
        if (r.error) throw r.error
        if (active) setPhoto(r.data ?? null)
      } catch {
        if (active) fail(true)
      } finally {
        if (active) load(false)
      }
    })()
    return () => {
      active = false
    }
  }, [client, id, retry])
  function start() {
    setDraft(saved)
    setPreview(photo)
    edit(true)
    warn('')
    say('')
  }
  async function upload(file?: File) {
    if (!file) return
    warn('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      warn(t('Choose a JPG, PNG or WebP photo up to 5 MB.', '5 MB లోపు JPG, PNG లేదా WebP ఎంచుకోండి.'))
      return
    }
    setBusy(true)
    try {
      const result = await portrait(file)
      if (!editing) start()
      setPreview(result)
    } catch {
      warn(t('Cannot open this photo. Try another one.', 'వేరే ఫోటోను ఎంచుకోండి.'))
    } finally {
      setBusy(false)
    }
  }
  async function save(ev: FormEvent) {
    ev.preventDefault()
    if (busy || failed || loading) return
    const name = draft.student_name.trim(),
      section = draft.section.trim()
    if (name.length < 2 || !section) {
      warn(t('Enter your full name and section.', 'పూర్తి పేరు, సెక్షన్ నమోదు చేయండి.'))
      return
    }
    setBusy(true)
    warn('')
    say('')
    try {
      const r = await client.rpc('portal_edit_profile', {
        student_id: id,
        full_name: name,
        grade: draft.class,
        class_section: section,
        change_photo: preview !== photo,
        jpeg: preview !== photo ? preview : null,
      })
      if (r.error) throw r.error
      setSaved({ ...draft, student_name: name, section })
      setPhoto(preview)
      edit(false)
      say(t('Profile saved.', 'ప్రొఫైల్ సేవ్ అయింది.'))
      try {
        await refresh(client)
      } catch {
        say(t('Saved. Reload to refresh your menu.', 'సేవ్ అయింది. పేజీ మళ్లీ తెరవండి.'))
      }
    } catch {
      warn(t('Could not save. Check your connection and try again.', 'సేవ్ కాలేదు. కనెక్షన్ చూసి మళ్లీ ప్రయత్నించండి.'))
    } finally {
      setBusy(false)
    }
  }
  const src = editing ? preview : photo
  const initials = saved.student_name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => Array.from(s)[0])
    .join('')
    .toUpperCase()
  const name = t('Full name', 'పూర్తి పేరు'),
    grade = t('Class', 'తరగతి'),
    section = t('Section', 'సెక్షన్')
  return (
    <section className="sp" lang={te ? 'te' : 'en'}>
      <div className="sp-top">
        <h1>{t('My Profile', 'నా ప్రొఫైల్')}</h1>
        {!editing && (
          <button disabled={busy || loading || failed} onClick={start}>
            <Pencil />
            {t('Edit profile', 'ప్రొఫైల్ మార్చండి')}
          </button>
        )}
      </div>
      <div className="sp-grid">
        <aside>
          <div className="sp-band" />
          <div className="sp-avatar">
            {src ? <img src={src} alt={t('Profile photo', 'ప్రొఫైల్ ఫోటో')} /> : initials}
          </div>
          <h2>{editing ? draft.student_name : saved.student_name}</h2>
          <p>{saved.portal_schools?.name}</p>
          <input
            hidden
            type="file"
            ref={picker}
            accept="image/jpeg,image/png,image/webp"
            aria-label={t('Choose photo', 'ఫోటో ఎంచుకోండి')}
            onChange={(ev) => {
              void upload(ev.target.files?.[0])
              ev.target.value = ''
            }}
          />
          {failed ? (
            <>
              <p role="alert">
                {t(
                  'Profile editing is unavailable. Ask your admin to check the profile setup.',
                  'ప్రొఫైల్ సెటప్ కోసం అడ్మిన్‌ను సంప్రదించండి.',
                )}
              </p>
              <button onClick={() => again(retry + 1)}>{t('Retry', 'మళ్లీ ప్రయత్నించండి')}</button>
            </>
          ) : (
            <>
              <button className="sp-soft" disabled={busy || loading} onClick={() => picker.current?.click()}>
                <Camera />
                {src ? t('Change photo', 'ఫోటో మార్చండి') : t('Upload photo', 'ఫోటో పెట్టండి')}
              </button>
              {src && (
                <button
                  className="sp-remove"
                  disabled={busy}
                  onClick={() => {
                    if (!editing) start()
                    setPreview(null)
                    warn('')
                  }}
                >
                  <Trash2 />
                  {t('Remove photo', 'ఫోటో తీసేయండి')}
                </button>
              )}
              <small>{t('JPG, PNG or WebP · up to 5 MB', 'JPG, PNG లేదా WebP · 5 MB వరకు')}</small>
            </>
          )}
        </aside>
        <form onSubmit={save}>
          <h2>{editing ? t('Edit profile', 'ప్రొఫైల్ మార్చండి') : t('Student details', 'విద్యార్థి వివరాలు')}</h2>
          <div className="sp-fields">
            <label>
              <span>
                <UserRound />
                {name}
              </span>
              {editing ? (
                <input
                  required
                  minLength={2}
                  maxLength={160}
                  disabled={busy}
                  value={draft.student_name}
                  onChange={(e) => setDraft({ ...draft, student_name: e.target.value })}
                />
              ) : (
                <strong>{saved.student_name}</strong>
              )}
            </label>
            <div>
              <span>
                <Mail />
                {t('Email address', 'ఇమెయిల్ చిరునామా')}
              </span>
              <strong>{profile.email}</strong>
            </div>
            <div>
              <span>
                <School />
                {t('School', 'పాఠశాల')}
              </span>
              <strong>{profile.portal_schools?.name || '—'}</strong>
            </div>
            <label>
              <span>
                <GraduationCap />
                {grade}
              </span>
              {editing ? (
                <select
                  disabled={busy}
                  value={draft.class}
                  onChange={(e) => setDraft({ ...draft, class: +e.target.value })}
                >
                  {[8, 9, 10].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              ) : (
                <strong>{saved.class}</strong>
              )}
            </label>
            <label>
              <span>
                <Users />
                {section}
              </span>
              {editing ? (
                <input
                  required
                  maxLength={30}
                  disabled={busy}
                  value={draft.section}
                  onChange={(e) => setDraft({ ...draft, section: e.target.value })}
                />
              ) : (
                <strong>{saved.section}</strong>
              )}
            </label>
          </div>
          {editing && (
            <small>
              {t(
                'Ask your school admin to change your school or email.',
                'పాఠశాల లేదా ఇమెయిల్ మార్పు కోసం అడ్మిన్‌ను సంప్రదించండి.',
              )}
            </small>
          )}
          {error && <p role="alert">{error}</p>}
          {notice && <p role="status">{notice}</p>}
          <div className="sp-actions">
            {editing ? (
              <>
                <button disabled={busy} type="submit">
                  <Check />
                  {busy ? t('Saving…', 'సేవ్ అవుతోంది…') : t('Save changes', 'మార్పులు సేవ్ చేయండి')}
                </button>
                <button
                  disabled={busy}
                  className="sp-soft"
                  type="button"
                  onClick={() => {
                    edit(false)
                    warn('')
                    setPreview(null)
                  }}
                >
                  {t('Cancel', 'రద్దు')}
                </button>
              </>
            ) : (
              <>
                <Link to="/progress">
                  <BookOpen />
                  {t('My Progress', 'నా పురోగతి')}
                  <ArrowRight />
                </Link>
                <Link className="sp-soft" to="/settings">
                  <Settings />
                  {t('Settings', 'సెట్టింగులు')}
                </Link>
              </>
            )}
          </div>
        </form>
      </div>
    </section>
  )
}
