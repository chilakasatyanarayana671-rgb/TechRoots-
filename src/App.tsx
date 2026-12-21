import AdminProgress, { AdminSearch } from './components/AdminProgress'
import { ReadAloud, TeluguIntro } from './components/ReadAloud'
import ExperimentLab from './kids/ExperimentLab'
import { StudentAccount, type Profile } from './components/StudentAccount'
import { useContext, useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  UserRound,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  Menu,
  X,
  CalendarDays,
  Clock,
  MapPin,
  Library,
  Users,
  Cpu,
  Settings,
  MessageSquare,
  ChartNoAxesCombined,
  Presentation,
  BookOpen,
  FileText,
  Search,
} from 'lucide-react'
import FileViewer from '@file-viewer/react'
import pdfRenderer from '@file-viewer/renderer-pdf'
import presentationRenderer from '@file-viewer/renderer-presentation'
import { getSupabaseClient } from './lib/supabase'
import type { SupabaseClient } from '@supabase/supabase-js'
import { StudentDashboard } from './components/StudentDashboard'
import { ConceptDemos } from './components/ConceptDemos'
import { getTopicLesson } from './data/topicLessons'
import { StudentId, loadProgress, type LocalTopicProgress, touchStudentTopic } from './lib/studentProgress'
import './portal.css'
import './design.css'
import { Banner, Logo, Metrics } from './components/PortalDesign'

type Row = Record<string, string | number | boolean | null>
const presentationSlideCount = 39
function authenticationErrorMessage(message: string, t: (en: string, te: string) => string) {
  const description = message.toLowerCase()
  if (/failed to fetch|network|fetcherror|load failed/.test(description)) {
    return t(
      'Network or server error. Could not reach Supabase. Check your connection and try again.',
      'నెట్వర్క్ లేదా సర్వర్ లోపం. Supabase‌కు చేరలేకపోయాము. కనెక్షన్‌ను తనిఖీ చేసి మళ్ళీ ప్రయత్నించండి.',
    )
  }
  if (/invalid login credentials|invalid_credentials/.test(description)) {
    return t('Invalid credentials. Email or password is incorrect.', 'తప్పుడు ఆధారాలు. ఇమెయిల్ లేదా పాస్‌వర్డ్ తప్పు.')
  }
  if (/email not confirmed|email_not_confirmed/.test(description)) {
    return t(
      'Email not verified. Confirm your email before signing in.',
      'ఇమెయిల్ ధృవీకరించలేదు. లాగిన్ చేయడానికి ఇమెయిల్‌ను ధృవీకరించండి.',
    )
  }
  if (/permission|42501/.test(description)) {
    return t(
      'Database permission denied. Please contact an administrator.',
      'డేటాబేస్ అనుమతి నిరాకరించబడింది. నిర్వాహకుడిని సంప్రదించండి.',
    )
  }
  return t(message, message)
}
export default function App() {
  const [client, setClient] = useState<SupabaseClient | null>(null),
    [access, setAccess] = useState('loading'),
    [error, setError] = useState(''),
    [loginNotice, setLoginNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [showPassword, setShowPassword] = useState(false),
    [resendSeconds, setResendSeconds] = useState(0),
    [lang, setLang] = useState<'en' | 'te'>(localStorage.getItem('portal-language') === 'te' ? 'te' : 'en')
  const nav = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const active = document.querySelector('.portal-header a[aria-current="page"]')
    const heading = document.querySelector('main h1')?.textContent
    const page =
      location.pathname === '/'
        ? lang === 'te'
          ? 'హోమ్'
          : 'Home'
        : heading || active?.textContent || (lang === 'te' ? 'పాఠం' : 'Lesson')
    document.title = 'TechRoots | ' + page
  }, [location.pathname, lang, access])
  useEffect(() => {
    document.documentElement.scrollTop = 0
  }, [location.pathname])
  const [studentProfile, setStudentProfile] = useState<Profile | null>(null)
  const student = access === 'approved' ? (studentProfile?.user_id ?? null) : null
  const isAdminLoginPage = [
    '/login',
    '/student-login',
    '/signup',
    '/forgot-password',
    '/reset-password',
  ].includes(location.pathname)
  const isStudentPortalChrome =
    access !== 'admin' &&
    !location.pathname.startsWith('/admin') &&
    location.pathname !== '/login' &&
    location.pathname !== '/reset-password'
  const t = (en: string, te: string) => (lang === 'te' ? te : en)
  async function refresh(c: SupabaseClient): Promise<string> {
    const { data, error: sessionError } = await c.auth.getSession()
    if (sessionError) {
      setError(sessionError.message)
      setAccess('blocked')
      return 'blocked'
    }
    if (!data.session) {
      setAccess('guest')
      setError('')
      return 'guest'
    }
    if (!data.session.user.email_confirmed_at) {
      setError(
        t(
          'Please verify your email using the confirmation link before signing in.',
          'లాగిన్ చేయడానికి ఇమెయిల్ నిర్ధారణ లింక్‌ను ఉపయోగించి మీ ఇమెయిల్‌ను నిర్ధారించండి.',
        ),
      )
      setAccess('email_pending')
      return 'email_pending'
    }
    const preference = await c
      .from('portal_student_preferences')
      .select('language')
      .eq('user_id', data.session.user.id)
      .limit(1)
    if (!preference.error) {
      const savedLanguage = preference.data?.[0]?.language
      if (savedLanguage === 'te' || savedLanguage === 'en') setLang(savedLanguage)
    }
    const r = await c.rpc('portal_access')
    if (r.error) {
      const message = r.error.message.toLowerCase()
      setError(
        message.includes('permission') || r.error.code === '42501'
          ? t(
              'Database permission denied. Please contact an administrator.',
              'డేటాబేస్ అనుమతి నిరాకరించబడింది. నిర్వాహకుడిని సంప్రదించండి.',
            )
          : t('Could not check approval status. Please try again.', 'ఆమోద స్థితిని తనిఖీ చేయలేకపోయాము. మళ్ళీ ప్రయత్నించండి.'),
      )
      setAccess('blocked')
      return 'blocked'
    }
    if (typeof r.data !== 'string') {
      setError('The portal access service returned an invalid response.')
      setAccess('blocked')
      return 'blocked'
    }

    if (r.data !== 'admin') {
      const profileResult = await c
        .from('portal_students')
        .select('user_id,school_id,student_name,class,section,status,email,portal_schools(status,name)')
        .eq('user_id', data.session.user.id)
        .limit(1)
      if (profileResult.error) {
        const message = profileResult.error.message.toLowerCase()
        setError(
          message.includes('permission') || profileResult.error.code === '42501'
            ? t(
                'Database permission denied. Please contact an administrator.',
                'డేటాబేస్ అనుమతి నిరాకరించబడింది. నిర్వాహకుడిని సంప్రదించండి.',
              )
            : t('Could not load the student profile.', 'విద్యార్థి ప్రొఫైల్‌ను లోడ్ చేయలేకపోయాము.'),
        )
        setAccess('blocked')
        return 'blocked'
      }
      const profile = profileResult.data?.[0]
      setStudentProfile((profile as unknown as Profile) ?? null)
      if (!profile && r.data === 'unregistered') {
        setError(
          t(
            'Student profile missing. Register or contact an administrator.',
            'విద్యార్థి ప్రొఫైల్ లేదు. నమోదు చేసుకోండి లేదా నిర్వాహకుడిని సంప్రదించండి.',
          ),
        )
      } else if (r.data === 'rejected') {
        setError(
          t('Application rejected. Contact your administrator.', 'దరఖాస్తు తిరస్కరించబడింది. నిర్వాహకుడిని సంప్రదించండి.'),
        )
      } else if (r.data === 'pending') {
        const schoolStatus = (profile as { portal_schools?: { status?: string } } | undefined)?.portal_schools
          ?.status
        const studentStatus = (profile as { status?: string } | undefined)?.status
        setError(
          schoolStatus === 'rejected' || studentStatus === 'rejected'
            ? t(
                'Application rejected. Contact your administrator.',
                'దరఖాస్తు తిరస్కరించబడింది. నిర్వాహకుడిని సంప్రదించండి.',
              )
            : schoolStatus === 'pending' || !schoolStatus
              ? t('School approval pending.', 'పాఠశాల ఆమోదం పెండింగ్‌లో ఉంది.')
              : studentStatus === 'pending'
                ? t('Student approval pending.', 'విద్యార్థి ఆమోదం పెండింగ్‌లో ఉంది.')
                : t('Approval status pending.', 'ఆమోద స్థితి పెండింగ్‌లో ఉంది.'),
        )
      } else if (r.data === 'approved') {
        setError('')
      } else {
        setError('')
      }
    } else {
      setError('')
    }
    setAccess(r.data)
    return r.data
  }
  useEffect(() => {
    let stop = false
    let unsubscribe = () => {}
    void getSupabaseClient()
      .then((c) => {
        if (stop) return
        setClient(c)
        if (!c) {
          setAccess('guest')
          setError('Supabase configuration required')
          return
        }
        void refresh(c)
        const { data } = c.auth.onAuthStateChange((_event, session) => {
          setTimeout(() => {
            if (!stop) {
              if (!session) {
                setAccess('guest')
                setError('')
              } else {
                void refresh(c)
              }
            }
          }, 0)
        })
        unsubscribe = () => data.subscription.unsubscribe()
        const refreshOnVisibility = () => {
          if (!stop && document.visibilityState === 'visible') void refresh(c)
        }
        window.addEventListener('focus', refreshOnVisibility)
        document.addEventListener('visibilitychange', refreshOnVisibility)
        const previousUnsubscribe = unsubscribe
        unsubscribe = () => {
          previousUnsubscribe()
          window.removeEventListener('focus', refreshOnVisibility)
          document.removeEventListener('visibilitychange', refreshOnVisibility)
        }
      })
      .catch((e) => {
        setError(String(e))
        setAccess('blocked')
      })
    return () => {
      stop = true
      unsubscribe()
    }
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    localStorage.setItem('portal-language', lang)
    if (client && (access === 'approved' || access === 'admin')) {
      void client.auth.getSession().then(({ data }) => {
        const userId = data.session?.user.id
        if (!userId) return
        void client
          .from('portal_student_preferences')
          .upsert({ user_id: userId, language: lang, updated_at: new Date().toISOString() })
      })
    }
  }, [lang, client, access])
  useEffect(() => {
    if (resendSeconds <= 0) return
    const timer = window.setTimeout(() => setResendSeconds((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [resendSeconds])
  const allowed = access === 'approved' || access === 'admin'
  function guard(node: React.ReactNode, admin = false) {
    if (!admin) return node
    return access === 'loading' ? (
      <p role="status">{t('Loading…', 'లోడ్ అవుతోంది…')}</p>
    ) : access === 'admin' ? (
      node
    ) : (
      <Navigate to="/login" replace />
    )
  }
  async function auth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setLoginNotice('')
    if (!client || busy) return
    localStorage.setItem('tr-session-mode', 'persistent')
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email')).trim(),
      password = String(f.get('password'))
    setBusy(true)
    try {
      const r = await client.auth.signInWithPassword({ email, password })
      if (r.error) {
        const message = authenticationErrorMessage(r.error.message, t)
        setError(message)
        if (
          /email not confirmed|email_not_confirmed/i.test(`${r.error.code ?? ''} ${r.error.message ?? ''}`)
        ) {
          setAccess('email_pending')
        }
        return
      }
      const currentAccess = await refresh(client)
      if (currentAccess === 'admin') nav('/admin')
      else {
        await client.auth.signOut()
        setAccess('guest')
        setLoginNotice(
          t(
            'Students can use all learning pages without signing in. This sign-in is only for the Super Admin.',
            'విద్యార్థులు లాగిన్ లేకుండానే అన్ని అభ్యాస పేజీలను ఉపయోగించవచ్చు. ఈ లాగిన్ సూపర్ అడ్మిన్ కోసం మాత్రమే.',
          ),
        )
      }
    } catch (e) {
      setError(authenticationErrorMessage(e instanceof Error ? e.message : String(e), t))
    } finally {
      setBusy(false)
    }
  }
  async function resendVerification() {
    if (!client) return
    if (resendSeconds > 0) return
    const emailInput = document.querySelector<HTMLInputElement>('input[name="email"]')
    const email = emailInput?.value.trim()
    if (!email) {
      setError(t('Enter your email address first.', 'ముందుగా మీ ఇమెయిల్ చిరునామా నమోదు చేయండి.'))
      return
    }
    setBusy(true)
    setError('')
    const result = await client.auth.resend({ type: 'signup', email })
    if (result.error) {
      setError(authenticationErrorMessage(result.error.message, t))
    } else {
      setResendSeconds(60)
      setError(t('Verification email sent. Check your inbox.', 'ధృవీకరణ ఇమెయిల్ పంపబడింది. ఇన్‌బాక్స్ చూడండి.'))
    }
    setBusy(false)
  }
  async function signOut() {
    if (!client) return
    setError('')
    try {
      const { error: signOutError } = await client.auth.signOut()
      if (signOutError) {
        setError(signOutError.message)
        return
      }
      setAccess('guest')
      nav(access === 'approved' ? '/student-login' : '/login')
    } catch (e) {
      setError(String(e))
    }
  }
  function form() {
    return (
      <section className="admin-login-layout">
        <aside className="admin-login-intro">
          <div className="admin-login-emblem" aria-hidden="true">
            <Logo size={64} />
          </div>
          <p className="admin-login-kicker">{t('TECHROOTS • ADMIN PORTAL', 'టెక్‌రూట్స్ • అడ్మిన్ పోర్టల్')}</p>
          <h2>{t('Welcome back', 'తిరిగి స్వాగతం')}</h2>
          <p className="admin-login-description">
            {t(
              'Sign in to manage learning resources and support your student community.',
              'అభ్యాస వనరులను నిర్వహించడానికి, విద్యార్థులకు సహాయం చేయడానికి సైన్ ఇన్ చేయండి.',
            )}
          </p>
          <div className="admin-login-secure-note">
            <LockKeyhole size={18} aria-hidden="true" />
            <span>{t('Secure administrator access', 'నిర్వాహకులకు సురక్షిత ప్రవేశం')}</span>
          </div>
        </aside>
        <section className="portal-card admin-login-card">
          <div className="admin-login-card-heading">
            <div className="admin-login-card-icon" aria-hidden="true">
              <LockKeyhole size={20} />
            </div>
            <div>
              <p className="admin-login-card-kicker">{t('ADMINISTRATOR ACCESS', 'నిర్వాహకుల ప్రవేశం')}</p>
              <h1>{t('Super Admin sign in', 'సూపర్ అడ్మిన్ లాగిన్')}</h1>
            </div>
          </div>
          {loginNotice && (
            <p className="portal-status" role="status">
              {loginNotice}
            </p>
          )}
          {!['guest', 'loading', 'approved', 'admin'].includes(access) && (
            <>
              <p role="status">
                {access === 'rejected'
                  ? t(
                      'Access rejected. Contact your administrator.',
                      'ప్రవేశం తిరస్కరించబడింది. నిర్వాహకుడిని సంప్రదించండి.',
                    )
                  : access === 'email_pending'
                    ? t('Email verification is required.', 'ఇమెయిల్ ధృవీకరణ అవసరం.')
                    : access === 'unregistered'
                      ? t(
                          'Students can use the learning pages without an account.',
                          'విద్యార్థులు ఖాతా లేకుండానే అభ్యాస పేజీలను ఉపయోగించవచ్చు.',
                        )
                      : t(
                          'Access pending. School and student approval are required.',
                          'ప్రవేశం పెండింగ్‌లో ఉంది. పాఠశాల మరియు విద్యార్థి ఆమోదం అవసరం.',
                        )}
              </p>
              {access === 'email_pending' && (
                <button
                  type="button"
                  disabled={busy || resendSeconds > 0}
                  onClick={() => void resendVerification()}
                >
                  {resendSeconds > 0
                    ? t(`Resend available in ${resendSeconds}s`, `${resendSeconds} సెకన్లలో మళ్లీ పంపవచ్చు`)
                    : t('Resend Verification Email', 'ధృవీకరణ ఇమెయిల్ మళ్లీ పంపు')}
                </button>
              )}
            </>
          )}
          <form onSubmit={(e) => void auth(e)}>
            <div className="admin-login-field">
              <label htmlFor="admin-email">{t('Email', 'ఇమెయిల్')}</label>
              <div className="admin-login-input-wrap">
                <Mail size={18} aria-hidden="true" />
                <input id="admin-email" name="email" type="email" autoComplete="username" required />
              </div>
            </div>
            <div className="admin-login-field">
              <label htmlFor="admin-password">{t('Password', 'పాస్‌వర్డ్')}</label>
              <div className="admin-login-input-wrap">
                <KeyRound size={18} aria-hidden="true" />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  minLength={1}
                />
                <button
                  type="button"
                  className="admin-password-toggle"
                  aria-label={
                    showPassword ? t('Hide password', 'పాస్‌వర్డ్ దాచు') : t('Show password', 'పాస్‌వర్డ్ చూపించు')
                  }
                  aria-controls="admin-password"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? (
                    <EyeOff size={19} aria-hidden="true" />
                  ) : (
                    <Eye size={19} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
            <button className="admin-login-submit" disabled={busy || !client}>
              {busy ? t('Signing in…', 'లాగిన్ అవుతోంది…') : t('Sign in', 'లాగిన్')}
            </button>
          </form>
          <p className="admin-login-note">
            {t(
              'Student learning pages are free and do not require an account.',
              'విద్యార్థుల అభ్యాస పేజీలు ఉచితం; ఖాతా అవసరం లేదు.',
            )}
          </p>
        </section>
      </section>
    )
  }
  return (
    <>
      <header
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setOpen(false)
            toggle.current?.focus()
          }
        }}
        className={
          isAdminLoginPage
            ? 'portal-header admin-login-header'
            : isStudentPortalChrome
              ? 'portal-header student-portal-header'
              : 'portal-header'
        }
      >
        <Link onClick={() => setOpen(false)} className="portal-brand" aria-label="TechRoots" to="/">
          <Logo />
          <strong>TechRoots</strong>
        </Link>
        <button
          ref={toggle}
          className="tr-toggle"
          aria-controls="tr-menu"
          aria-expanded={open}
          aria-label={t('Toggle menu', 'మెనూ')}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="tr-menu" className={open ? 'shown' : ''} onClick={() => setOpen(false)}>
          <NavLink to="/team">{t('Meet Our Team', 'మా బృందం')}</NavLink>
          {access === 'admin' && (
            <NavLink to="/admin/team">{t('Our Team Update', 'బృందం నవీకరణ')}</NavLink>
          )}
          <NavLink to="/">{t('Home', 'హోమ్')}</NavLink>
          <NavLink to="/technology">{t('Technology Around Us', 'మన చుట్టూ ఉన్న సాంకేతికత')}</NavLink>
          <NavLink to="/progress">{t('My Progress', 'నా పురోగతి')}</NavLink>
          <NavLink to="/virtual-lab">{t('Virtual Lab', 'వర్చువల్ ల్యాబ్')}</NavLink>
          <NavLink to="/schedule">{t('Schedule', 'కార్యక్రమ సమయం')}</NavLink>
          <NavLink to="/resources">{t('Resources', 'వనరులు')}</NavLink>
          <NavLink to={access === 'admin' ? '/admin/feedback' : '/feedback'}>
            {access === 'admin' ? t('Review feedback', 'అభిప్రాయాలను చూడండి') : t('Feedback', 'అభిప్రాయం')}
          </NavLink>
          <NavLink to="/settings">{t('Settings', 'సెట్టింగులు')}</NavLink>
          {access === 'admin' ? (
            <NavLink end to="/admin">
              Super Admin
            </NavLink>
          ) : student ? (
            <NavLink to="/profile">
              <UserRound size={17} />
              <span>{studentProfile?.student_name}</span>
            </NavLink>
          ) : null}
          {access !== 'guest' && access !== 'loading' && (
            <button onClick={() => void signOut()}>{t('Sign out', 'లాగ్ అవుట్')}</button>
          )}
        </nav>
        {!student && access !== 'admin' && (
          <NavLink className="login-direct" to="/student-login" aria-label={t('Student Login', 'విద్యార్థి లాగిన్')} onClick={() => setOpen(false)}>
            <UserRound size={17} aria-hidden="true" />
            <span>{t('Student Login', 'విద్యార్థి లాగిన్')}</span>
          </NavLink>
        )}
        <div className="portal-language-switch" aria-label={t('Language', 'భాష')}>
          <button
            type="button"
            className={lang === 'en' ? 'active' : ''}
            aria-pressed={lang === 'en'}
            onClick={() => {
              setLang('en')
              setOpen(false)
            }}
          >
            English
          </button>
          <button
            type="button"
            className={lang === 'te' ? 'active' : ''}
            aria-pressed={lang === 'te'}
            onClick={() => {
              setLang('te')
              setOpen(false)
            }}
          >
            తెలుగు
          </button>
        </div>
      </header>
      <main className={isAdminLoginPage ? 'portal-main admin-login-main' : 'portal-main'}>
        {error && (
          <p role="alert" className="portal-error">
            {error}
          </p>
        )}
        <StudentId.Provider value={student}>
          <Routes key={student || 'public'}>
            <Route
              path="/login"
              element={
                access === 'admin' ? (
                  <Navigate to="/admin" replace />
                ) : allowed ? (
                  <Navigate to="/" replace />
                ) : (
                  form()
                )
              }
            />
            {['student-login', 'signup', 'forgot-password', 'reset-password', 'profile'].map((mode) => (
              <Route
                key={mode}
                path={'/' + mode}
                element={
                  mode === 'profile' && access === 'loading' ? (
                    <p role="status">{t('Loading…', 'లోడ్ అవుతోంది…')}</p>
                  ) : mode !== 'reset-password' && access === 'admin' ? (
                    <Navigate to="/admin" replace />
                  ) : student && ['student-login', 'signup'].includes(mode) ? (
                    <Navigate to="/progress" replace />
                  ) : mode === 'profile' && !student ? (
                    <Navigate to="/student-login" replace />
                  ) : (
                    <StudentAccount
                      key={mode}
                      mode={mode}
                      profile={studentProfile}
                      client={client}
                      te={lang === 'te'}
                      access={access}
                      refresh={refresh}
                    />
                  )
                }
              />
            ))}
            <Route
              path="/team"
              element={
                <Records
                  client={client}
                  key="team_members"
                  table="team_members"
                  lang={lang}
                  title={t('Meet Our Team', 'మా బృందం')}
                />
              }
            />
            <Route
              path="/"
              element={guard(
                client ? (
                  <StudentDashboard client={client} language={lang} onContinue={() => nav('/progress')} />
                ) : null,
              )}
            />
            <Route path="/virtual-lab" element={guard(<ExperimentLab language={lang} />)} />
            <Route
              path="/technology"
              element={guard(
                <>
                  <Banner
                    icon={Cpu}
                    title={t('Explore Technology Around Us', 'మన చుట్టూ ఉన్న సాంకేతికతను అన్వేషించండి')}
                  />
                  <ConceptDemos language={lang} />
                </>,
              )}
            />
            <Route
              path="/progress"
              element={guard(client ? <ProgressPage client={client} language={lang} /> : null)}
            />
            <Route
              path="/topic/:topicId"
              element={guard(client ? <TopicPage client={client} language={lang} /> : null)}
            />
            <Route
              path="/schedule"
              element={guard(
                <Records
                  client={client}
                  key="portal_schedule"
                  table="portal_schedule"
                  lang={lang}
                  title={t('Program Schedule', 'కార్యక్రమ సమయం')}
                />,
              )}
            />
            <Route path="/resources/presentation" element={guard(<PresentationPage language={lang} />)} />
            <Route
              path="/resources/view/:resourceId"
              element={<ResourceViewerPage client={client} language={lang} />}
            />
            <Route
              path="/resources"
              element={guard(
                <Records
                  client={client}
                  key="portal_resources"
                  table="portal_resources"
                  lang={lang}
                  title={t('Learning resources', 'అభ్యాస వనరులు')}
                />,
              )}
            />
            <Route
              path="/feedback"
              element={
                access === 'admin' ? (
                  <Navigate to="/admin/feedback" replace />
                ) : (
                  guard(client ? <FeedbackPage client={client} lang={lang} /> : null)
                )
              }
            />
            <Route
              path="/settings"
              element={guard(
                <section className="tr-settings">
                  <Banner icon={Settings} title={t('Settings', 'సెట్టింగులు')} />
                  <label className="portal-card">
                    {t('Language', 'భాష')}
                    <select value={lang} onChange={(e) => setLang(e.target.value === 'te' ? 'te' : 'en')}>
                      <option value="en">English</option>
                      <option value="te">తెలుగు</option>
                    </select>
                  </label>
                </section>,
              )}
            />
            <Route
              path="/admin/feedback"
              element={guard(<Admin client={client} initialTable="portal_student_feedback" />, true)}
            />
            <Route
              path="/admin/team"
              element={guard(<Admin key="admin-team" client={client} initialTable="team_members" />, true)}
            />
            <Route path="/admin/*" element={guard(<Admin client={client} />, true)} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </StudentId.Provider>
      </main>
      <footer
        className={
          isAdminLoginPage
            ? 'portal-footer admin-login-footer'
            : isStudentPortalChrome
              ? 'portal-footer student-portal-footer'
              : 'portal-footer'
        }
      >
        <Link className="footer-logo" to="/">
          <Logo size={42} />
          TechRoots
        </Link>
        <p>
          {t(
            'With respect and gratitude to the District Educational Officer for supporting student learning.',
            'విద్యార్థుల అభ్యాసానికి మద్దతు అందిస్తున్న జిల్లా విద్యాశాఖాధికారికి గౌరవపూర్వక కృతజ్ఞతలు.',
          )}
        </p>
        <a href="https://cse.ap.gov.in/DSE/Welcome.do" target="_blank" rel="noreferrer">
          {t('Andhra Pradesh Department of School Education', 'ఆంధ్రప్రదేశ్ పాఠశాల విద్యాశాఖ')}
        </a>
      </footer>
    </>
  )
}
function FeedbackPage({ client, lang }: { client: SupabaseClient; lang: string }) {
  const te = lang === 'te'
  const [category, setCategory] = useState('lesson')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)

  async function submitFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus('')
    setSaving(true)
    try {
      const result = await client.from('portal_student_feedback').insert({
        category,
        message: message.trim(),
      })
      if (result.error) throw result.error
      setMessage('')
      setCategory('lesson')
      setStatus(te ? 'మీ అభిప్రాయం విజయవంతంగా పంపబడింది. ధన్యవాదాలు!' : 'Your feedback was submitted. Thank you!')
    } catch (error) {
      const detail =
        error && typeof error === 'object' && 'message' in error
          ? String((error as { message: unknown }).message)
          : ''
      setStatus(
        detail || (te ? 'అభిప్రాయాన్ని పంపలేకపోయాము. మళ్లీ ప్రయత్నించండి.' : 'Could not submit feedback. Please try again.'),
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="feedback-page">
      <Banner
        icon={MessageSquare}
        kicker={te ? 'మీ సూచనలు మాకు ముఖ్యం' : 'Help Us Improve'}
        title={te ? 'మీ అభిప్రాయం పంచుకోండి' : 'Share Your Feedback'}
      >
        <p>
          {te
            ? 'మీ అభిప్రాయం మీ అభ్యాస అనుభవాన్ని మెరుగుపరచడంలో సహాయపడుతుంది. పాఠాలు, వెబ్‌సైట్ లేదా వర్చువల్ ల్యాబ్‌లో మీకు నచ్చినవి, మెరుగుపరచాల్సినవి చెప్పండి.'
            : 'Your feedback helps us create a better learning experience. Tell us what you enjoyed and how we can improve our lessons, website or virtual lab.'}
        </p>
      </Banner>
      <form className="portal-card feedback-form" onSubmit={(event) => void submitFeedback(event)}>
        <label>
          {te ? 'అభిప్రాయం ఏ విషయం గురించి?' : 'What is your feedback about?'}
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="lesson">{te ? 'పాఠాలు' : 'Lessons'}</option>
            <option value="website">{te ? 'వెబ్‌సైట్' : 'Website'}</option>
            <option value="virtual_lab">{te ? 'వర్చువల్ ల్యాబ్' : 'Virtual lab'}</option>
            <option value="other">{te ? 'ఇతర విషయం' : 'Other'}</option>
          </select>
        </label>
        <label>
          {te ? 'మీ సందేశం' : 'Your message'}
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            minLength={5}
            maxLength={2000}
            required
            rows={6}
            placeholder={te ? 'మీ అభిప్రాయాన్ని ఇక్కడ రాయండి…' : 'Write your feedback here…'}
          />
          <small>{message.length}/2000</small>
        </label>
        {status && (
          <p
            className={
              status.includes('submitted') || status.includes('విజయవంతంగా') ? 'portal-status' : 'portal-error'
            }
            role="status"
            aria-live="polite"
          >
            {status}
          </p>
        )}
        <button type="submit" disabled={saving || message.trim().length < 5}>
          {saving ? (te ? 'పంపుతోంది…' : 'Sending…') : te ? 'అభిప్రాయం పంపండి' : 'Send feedback'}
        </button>
      </form>
      <p className="feedback-privacy">
        {te
          ? 'మీ అభిప్రాయం అనామకంగా ఉంటుంది; నిర్వాహకులు మాత్రమే చూస్తారు.'
          : 'Feedback is anonymous and visible only to portal administrators.'}
      </p>
    </section>
  )
}

function PresentationPage({ language }: { language: 'en' | 'te' }) {
  const te = language === 'te'
  const [slide, setSlide] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')
  const viewerRef = useRef<HTMLDivElement>(null)
  const pdfPath = '/learning-resources/fundamentals-of-electronics-and-embedded-systems.pdf'
  const pptxPath = '/learning-resources/fundamentals-of-electronics-and-embedded-systems.pptx'
  useEffect(() => {
    function updateFullscreenState() {
      setIsFullscreen(document.fullscreenElement === viewerRef.current)
    }
    document.addEventListener('fullscreenchange', updateFullscreenState)
    return () => document.removeEventListener('fullscreenchange', updateFullscreenState)
  }, [])
  async function toggleFullscreen() {
    setFullscreenError('')
    const viewer = viewerRef.current
    if (!viewer) {
      setFullscreenError('Could not enter full screen: the slide viewer is unavailable.')
      return
    }
    let action = 'enter'
    try {
      if (document.fullscreenElement === viewer) {
        action = 'exit'
        await document.exitFullscreen()
      } else {
        if (document.fullscreenElement) await document.exitFullscreen()
        await viewer.requestFullscreen()
      }
    } catch (error) {
      setFullscreenError(
        `Could not ${action} full screen: ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  }
  return (
    <section className="presentation-viewer">
      <Link to="/resources">{te ? 'వనరులకు తిరిగి వెళ్ళండి' : 'Back to resources'}</Link>
      <p className="eyebrow">{te ? 'నా అభ్యాసం' : 'My learning'}</p>
      <h1>Fundamentals of Electronics and Embedded Systems</h1>
      <p>
        {te
          ? 'బాణం బటన్లు లేదా కీబోర్డ్ బాణాలతో స్లైడ్‌లను మార్చండి.'
          : 'Use the arrow buttons or keyboard arrows to move through the slides.'}
      </p>
      <div
        ref={viewerRef}
        className="slide-viewer"
        role="region"
        aria-label="Presentation slide viewer"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            event.preventDefault()
            setSlide((current) => Math.min(presentationSlideCount, current + 1))
          } else if (event.key === 'ArrowLeft') {
            event.preventDefault()
            setSlide((current) => Math.max(1, current - 1))
          }
        }}
      >
        <div className="slide-viewer-toolbar">
          <strong>Fundamentals of Electronics and Embedded Systems</strong>
          <button type="button" aria-pressed={isFullscreen} onClick={() => void toggleFullscreen()}>
            {te
              ? isFullscreen
                ? 'పూర్తి స్క్రీన్ మూసివేయండి'
                : 'పూర్తి స్క్రీన్'
              : isFullscreen
                ? 'Exit full screen'
                : 'Full screen'}
          </button>
        </div>
        <img
          className="slide-viewer-image"
          src={`/learning-resources/slides/slide-${String(slide).padStart(3, '0')}.jpg`}
          alt={`Slide ${slide} of ${presentationSlideCount}`}
        />
        <div
          className="slide-progress"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={presentationSlideCount}
          aria-valuenow={slide}
          aria-valuetext={`Slide ${slide} of ${presentationSlideCount}`}
        >
          <span style={{ width: `${(slide / presentationSlideCount) * 100}%` }} />
        </div>
        <div className="slide-controls">
          <button
            type="button"
            disabled={slide === 1}
            onClick={() => setSlide((current) => Math.max(1, current - 1))}
          >
            {te ? 'మునుపటి స్లైడ్' : 'Previous slide'}
          </button>
          <span aria-live="polite">
            {slide} / {presentationSlideCount}
          </span>
          <button
            type="button"
            disabled={slide === presentationSlideCount}
            onClick={() => setSlide((current) => Math.min(presentationSlideCount, current + 1))}
          >
            {te ? 'తర్వాతి స్లైడ్' : 'Next slide'}
          </button>
        </div>
        {fullscreenError && (
          <p className="slide-viewer-error" role="alert">
            {fullscreenError}
          </p>
        )}
      </div>
      <div className="presentation-actions">
        <a href={pdfPath} download>
          {te ? 'PDFను డౌన్‌లోడ్ చేయండి' : 'Download PDF'}
        </a>
        <a href={pptxPath} download>
          {te ? 'PowerPoint‌ను డౌన్‌లోడ్ చేయండి' : 'Download PowerPoint'}
        </a>
      </div>
    </section>
  )
}

function ResourceViewerPage({ client, language }: { client: SupabaseClient | null; language: 'en' | 'te' }) {
  const { resourceId } = useParams()
  const te = language === 'te'
  const [loadState, setLoadState] = useState<{
    resourceId: string
    error?: string
    resource?: {
      title: string
      filename: string
      type: string
      buffer: ArrayBuffer
    }
  } | null>(null)
  const currentLoad = loadState?.resourceId === resourceId ? loadState : null
  const resource = currentLoad?.resource ?? null
  const error =
    currentLoad?.error ??
    (!client || !resourceId ? (te ? 'ఈ వనరును తెరవలేకపోయాము.' : 'This resource could not be opened.') : '')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')
  const viewerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let live = true
    if (!client || !resourceId)
      return () => {
        live = false
      }

    void (async () => {
      const { data, error: rowError } = await client
        .from('portal_resources')
        .select('title_en,title_te,storage_path')
        .eq('id', resourceId)
        .eq('published', true)
        .maybeSingle()
      if (rowError) throw new Error(rowError.message)
      if (!data?.storage_path) {
        throw new Error(te ? 'ప్రచురించిన ఫైల్ కనుగొనబడలేదు.' : 'Published resource file was not found.')
      }

      const { data: file, error: fileError } = await client.storage
        .from('portal-resources')
        .download(String(data.storage_path))
      if (fileError) throw new Error(fileError.message)
      if (!file) throw new Error(te ? 'ఫైల్ ఖాళీగా ఉంది.' : 'The resource file is empty.')

      const extension = String(data.storage_path).toLowerCase().split('.').pop() ?? ''
      const extensionByMimeType: Record<string, string> = {
        'application/pdf': 'pdf',
        'application/vnd.ms-powerpoint': 'ppt',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
      }
      const contentType = file.type.toLowerCase()
      const type =
        extensionByMimeType[contentType] ?? (['pdf', 'ppt', 'pptx'].includes(extension) ? extension : '')
      if (!type) {
        throw new Error(
          te
            ? 'ఈ వీక్షకుడు PDF, PPT లేదా PPTX ఫైళ్లను మాత్రమే తెరుస్తుంది.'
            : 'This viewer supports PDF, PPT, and PPTX files only.',
        )
      }
      const title = String(data[`title_${language}`] ?? data.title_en ?? 'Learning resource')
      const filename = `${title.replace(/[\\/:*?"<>|]/g, '-')}.${type}`
      const buffer = await file.arrayBuffer()
      if (live) setLoadState({ resourceId, resource: { title, filename, type, buffer } })
    })().catch((loadError: unknown) => {
      if (live) {
        setLoadState({
          resourceId,
          error: loadError instanceof Error ? loadError.message : String(loadError),
        })
      }
    })

    return () => {
      live = false
    }
  }, [client, language, resourceId, te])

  useEffect(() => {
    function updateFullscreenState() {
      setIsFullscreen(document.fullscreenElement === viewerRef.current)
    }
    document.addEventListener('fullscreenchange', updateFullscreenState)
    return () => document.removeEventListener('fullscreenchange', updateFullscreenState)
  }, [])

  async function toggleFullscreen() {
    setFullscreenError('')
    const viewer = viewerRef.current
    if (!viewer) {
      setFullscreenError(te ? 'వీక్షకుడు అందుబాటులో లేదు.' : 'The viewer is unavailable.')
      return
    }
    try {
      if (document.fullscreenElement === viewer) await document.exitFullscreen()
      else {
        if (document.fullscreenElement) await document.exitFullscreen()
        await viewer.requestFullscreen()
      }
    } catch (fullscreenFailure) {
      setFullscreenError(
        `${te ? 'పూర్తి స్క్రీన్ తెరవలేకపోయాము' : 'Could not change fullscreen mode'}: ${
          fullscreenFailure instanceof Error ? fullscreenFailure.message : String(fullscreenFailure)
        }`,
      )
    }
  }

  return (
    <section className="presentation-viewer">
      <Link to="/resources">{te ? 'వనరులకు తిరిగి వెళ్ళండి' : 'Back to resources'}</Link>
      <p className="eyebrow">{te ? 'అభ్యాస వనరులు' : 'Learning resources'}</p>
      <h1>{resource?.title ?? (te ? 'వనరును తెరుస్తోంది…' : 'Opening resource…')}</h1>
      {error ? (
        <p className="portal-error" role="alert">
          {error}
        </p>
      ) : resource ? (
        <div className="resource-slide-viewer" ref={viewerRef}>
          <div className="slide-viewer-toolbar">
            <strong>{resource.title}</strong>
            <button type="button" aria-pressed={isFullscreen} onClick={() => void toggleFullscreen()}>
              {te
                ? isFullscreen
                  ? 'పూర్తి స్క్రీన్ మూసివేయండి'
                  : 'పూర్తి స్క్రీన్'
                : isFullscreen
                  ? 'Exit full screen'
                  : 'Full screen'}
            </button>
          </div>
          <FileViewer
            className="resource-file-viewer"
            buffer={resource.buffer}
            filename={resource.filename}
            name={resource.filename}
            type={resource.type}
            options={{
              autoRenderers: false,
              renderers: [pdfRenderer, presentationRenderer],
              rendererMode: 'replace',
            }}
          />
          {fullscreenError && (
            <p className="slide-viewer-error" role="alert">
              {fullscreenError}
            </p>
          )}
        </div>
      ) : (
        <p role="status">{te ? 'ఫైల్ లోడ్ అవుతోంది…' : 'Loading file…'}</p>
      )}
    </section>
  )
}

function ProgressPage({ client, language }: { client: SupabaseClient; language: 'en' | 'te' }) {
  const te = language === 'te'
  const [topics, setTopics] = useState<Array<{ id: string; title_en: string; title_te: string; description_en?: string; description_te?: string }>>([])
  const student = useContext(StudentId)
  const [progress, setProgress] = useState<Record<string, LocalTopicProgress>>({})
  const [error, setError] = useState('')
  useEffect(() => {
    let live = true
    void (async () => {
      const topicsResult = await client
        .from('portal_topics')
        .select('id,title_en,title_te,description_en,description_te')
        .eq('published', true)
        .order('title_en')
      if (!live) return
      if (topicsResult.error) setError(topicsResult.error.message)
      else setTopics((topicsResult.data ?? []) as Array<{ id: string; title_en: string; title_te: string; description_en?: string; description_te?: string }>)
      try {
        const state = await loadProgress(client, student)
        if (live) setProgress(state)
      } catch {
        if (live) setError(te ? 'పురోగతి లోడ్ కాలేదు' : 'Could not load progress.')
      }
    })()
    return () => {
      live = false
    }
  }, [client, student, te])
  const completed = topics.filter((topic) => progress[topic.id]?.completed).length
  const percent = topics.length ? Math.round((completed / topics.length) * 100) : 0
  return (
    <section className="progress-page">
      <Banner icon={ChartNoAxesCombined} title={te ? 'నా అభ్యాస పురోగతి' : 'My Learning Progress'}>
        <p>
          {te
            ? 'మీ పురోగతి చూడండి, పూర్తయిన పాఠాలను సమీక్షించండి, కొత్త విషయాలు నేర్చుకోండి.'
            : 'Track your progress, review completed lessons and continue exploring new topics.'}
        </p>
      </Banner>
      <Metrics
        total={topics.length}
        done={completed}
        started={topics.filter((t) => progress[t.id] && !progress[t.id].completed).length}
        te={te}
      />
      <p className="progress-storage-note">
        {student
          ? te
            ? 'మీ పురోగతి మీ ఖాతాకు సేవ్ అవుతుంది.'
            : 'Progress is saved to your account.'
          : te
            ? 'మీ పురోగతి ఈ బ్రౌజర్‌లో మాత్రమే సేవ్ అవుతుంది.'
            : 'Your progress is saved only in this browser.'}
      </p>
      {error && (
        <p className="portal-error" role="alert">
          {error}
        </p>
      )}
      <div className="progress-summary">
        <svg className="tr-ring" viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="40" r="34" />
          <circle cx="40" cy="40" r="34" pathLength="100" strokeDasharray={percent + ' 100'} />
          <text x="40" y="46" textAnchor="middle">
            {percent}%
          </text>
        </svg>
        <strong>
          {completed}/{topics.length}
        </strong>
        <span>{te ? `అంశాలు పూర్తయ్యాయి · ${percent}%` : `topics completed · ${percent}%`}</span>
        <div className="tr-bar">
          <div style={{ width: percent + '%' }} />
        </div>
      </div>
      <article className="portal-card learning-presentation-card">
        <Presentation />
        <div>
          <h2>
            {te
              ? 'ఎలక్ట్రానిక్స్ మరియు ఎంబెడెడ్ సిస్టమ్స్ ప్రాథమిక అంశాలు'
              : 'Fundamentals of Electronics and Embedded Systems'}
          </h2>
          <p>
            {te
              ? 'ఈ ప్రెజెంటేషన్‌ను స్లైడ్‌ల రూపంలో వీక్షించండి.'
              : 'Open the presentation and view its slides in your browser.'}
          </p>
        </div>
        <Link className="topic-card-action" to="/resources/presentation">
          {te ? 'ప్రెజెంటేషన్ తెరవండి' : 'Open presentation'}
        </Link>
      </article>
      {te && <TeluguIntro />}
      <div className="progress-topic-list">
        {topics.map((topic) => {
          const name = te ? topic.title_te.replace(/^నమూనా:\s*/, '') : topic.title_en.replace(/^Sample:\s*/i, '')
          const row = progress[topic.id]
          const status = row?.completed
            ? te
              ? 'పూర్తైంది'
              : 'Completed'
            : row
              ? te
                ? 'ప్రారంభమైంది'
                : 'In progress'
              : te
                ? 'ప్రారంభించలేదు'
                : 'Not started'
          return (
            <article className="portal-card progress-topic-card" key={topic.id}>
              <div>
                <h2>
                  <BookOpen />
                  {name}
                </h2>
                <span className={'tr-pill ' + (row?.completed ? 'done' : row ? 'started' : 'new')}>
                  {status}
                </span>
                <ReadAloud course={topic.title_en} te={te} title={name} text={() => [name, status, te ? topic.description_te : topic.description_en].filter(Boolean).join('. ')} />
                {row?.quiz_total && (
                  <p>
                    {te ? 'క్విజ్' : 'Last quiz'} · {row.quiz_score}/{row.quiz_total}
                  </p>
                )}
                {row?.completed_at && (
                  <p>
                    {te ? 'పూర్తి చేసిన సమయం' : 'Completed'}:{' '}
                    {new Date(row.completed_at).toLocaleString(te ? 'te-IN' : 'en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                )}
              </div>
              <Link className="topic-card-action" to={`/topic/${topic.id}`}>
                {row?.completed
                  ? te
                    ? 'మళ్లీ చదవండి'
                    : 'Review Lesson'
                  : row
                    ? te
                      ? 'నేర్చుకోవడం కొనసాగించండి'
                      : 'Continue Learning'
                    : te
                      ? 'నేర్చుకోవడం ప్రారంభించండి'
                      : 'Start Learning'}
              </Link>
            </article>
          )
        })}
        {!topics.length && !error && (
          <p>{te ? 'ఇంకా పాఠ్యాంశ విషయాలు ప్రచురించబడలేదు.' : 'No topics have been published yet.'}</p>
        )}
      </div>
    </section>
  )
}

function TopicPage({ client, language }: { client: SupabaseClient; language: 'en' | 'te' }) {
  const student = useContext(StudentId)
  const { topicId } = useParams()
  const te = language === 'te'
  const [topic, setTopic] = useState<Record<string, unknown> | null>(null)
  const [message, setMessage] = useState('')
  const [messageError, setMessageError] = useState(false)
  const [completionBusy, setCompletionBusy] = useState(false)
  const [topicCompleted, setTopicCompleted] = useState(false)
  const [quizAnswers, setQuizAnswers] = useState<Array<number | null>>([])
  const [ambientLight, setAmbientLight] = useState(25)
  const [temperatureC, setTemperatureC] = useState(35)
  const [temperatureLimit, setTemperatureLimit] = useState(30)
  const [obstacleDistance, setObstacleDistance] = useState(65)
  const [shoulderAngle, setShoulderAngle] = useState(35)
  const [elbowAngle, setElbowAngle] = useState(65)
  useEffect(() => {
    let live = true
    setQuizAnswers([])
    setMessage('')
    setMessageError(false)
    setTopicCompleted(false)
    setAmbientLight(25)
    setTemperatureC(35)
    setTemperatureLimit(30)
    setObstacleDistance(65)
    setShoulderAngle(35)
    setElbowAngle(65)
    if (!topicId) return
    if (!student) setTopicCompleted(touchStudentTopic(topicId).completed)
    void (async () => {
      const result = await client
        .from('portal_topics')
        .select('id,title_en,title_te,description_en,description_te,published')
        .eq('id', topicId)
        .limit(1)
      if (!live) return
      if (result.error) {
        setMessage(result.error.message)
        setMessageError(true)
      } else {
        setTopic((result.data?.[0] as Record<string, unknown>) ?? null)
        if (student && result.data?.length) {
          const sync = await client.rpc('portal_touch_topic', { topic_uuid: topicId, mark_completed: false })
          try {
            if (sync.error) throw sync.error
            const rows = await loadProgress(client, student)
            if (live && rows[topicId]?.completed) setTopicCompleted(true)
          } catch {
            if (live) {
              setMessageError(true)
              setMessage(te ? 'పురోగతి సేవ్ కాలేదు' : 'Could not sync progress.')
            }
          }
        }
      }
    })()
    return () => {
      live = false
    }
  }, [client, topicId, student])
  async function completeTopic() {
    if (!topicId || completionBusy) return
    setCompletionBusy(true)
    setMessage('')
    setMessageError(false)
    try {
      if (student) {
        const { error } = await client.rpc('portal_touch_topic', {
          topic_uuid: topicId,
          mark_completed: true,
        })
        if (error) throw new Error(te ? 'పురోగతి సేవ్ కాలేదు' : 'Unable to save completion. Please retry.')
      } else touchStudentTopic(topicId, true)
      setTopicCompleted(true)
      setMessage(
        student
          ? te
            ? 'పాఠం పూర్తయింది. ఖాతాలో సేవ్ అయింది.'
            : 'Lesson completed. Progress saved to your account.'
          : te
            ? 'అంశం పూర్తయింది. ఈ బ్రౌజర్‌లో పురోగతి సేవ్ అయింది.'
            : 'Lesson completed. Progress saved in this browser.',
      )
      setMessageError(false)
    } catch (error) {
      setTopicCompleted(false)
      setMessage(
        error instanceof Error
          ? error.message
          : te
            ? 'పూర్తి స్థితిని సేవ్ చేయలేకపోయాము. మళ్లీ ప్రయత్నించండి.'
            : 'Could not save completion. Please try again.',
      )
      setMessageError(true)
    } finally {
      setCompletionBusy(false)
    }
  }
  const titleEn = String(topic?.title_en ?? '').replace(/^Sample:\s*/i, '')
  const title = te ? String(topic?.title_te ?? titleEn).replace(/^నమూనా:\s*/, '') : titleEn
  useEffect(() => {
    if (title) document.title = 'TechRoots | ' + title
  }, [title])
  const descriptionEn = String(topic?.description_en ?? '')
  const descriptionTe = String(topic?.description_te ?? descriptionEn)
  const lesson = topic ? getTopicLesson(titleEn, descriptionEn, descriptionTe) : null
  const quizQuestions = lesson?.quiz?.questions ?? []
  const quizNumber = lesson ? lesson.sections.filter((section) => section.duration).length + 1 : 1
  const quizAnswered = quizAnswers.filter((answer) => answer !== null && answer !== undefined).length
  const quizScore = quizQuestions.reduce(
    (score, question, index) => score + (quizAnswers[index] === question.answerIndex ? 1 : 0),
    0,
  )
  useEffect(() => {
    if (!student || !topicId || !quizQuestions.length || quizAnswered !== quizQuestions.length) return
    let live = true
    void client
      .rpc('portal_save_quiz', { topic_uuid: topicId, score: quizScore, total: quizQuestions.length })
      .then(({ error }) => {
        if (live && error) {
          setMessageError(true)
          setMessage(te ? 'క్విజ్ ఫలితం సేవ్ కాలేదు' : 'Quiz score could not be saved.')
        }
      })
    return () => {
      live = false
    }
  }, [student, client, topicId, quizAnswered, quizQuestions.length, quizScore, te])
  return (
    <section className="topic-page">
      {message && (
        <p className={messageError ? 'portal-error' : 'portal-status'} role="status">
          {message}
        </p>
      )}
      {topic ? (
        <>
          <Link className="topic-back-link" to="/">
            ← {te ? 'పాఠ్యాంశ విషయాలకు తిరిగి వెళ్ళండి' : 'Back to curriculum topics'}
          </Link>
          <header className="topic-page-heading">
            <p className="eyebrow">{te ? 'దశలవారీ పాఠం' : 'Step-by-step tutorial'}</p>
            <h1>{title}</h1>
            <p>{te ? String(topic.description_te) : String(topic.description_en)}</p>
            {te && (topicId === '6a3d9328-7d23-4f2c-8171-0a1127d31882' ||
              /basic electronics|sensors.*controllers.*actuators/i.test(titleEn)) && <TeluguIntro />}
            <ReadAloud course={titleEn} te={te} title={title} text={() => [
              title, te ? descriptionTe : descriptionEn,
              ...(te ? lesson?.goalsTe ?? [] : lesson?.goals ?? []),
              ...(lesson?.sections.flatMap(section => [
                te ? section.headingTe : section.heading,
                te ? section.explanationTe : section.explanation,
                ...(te ? section.pointsTe ?? [] : section.points ?? []),
                section.formula,
                ...(section.table ? (te ? section.table.rowsTe : section.table.rows).map(row => row.join(', ')) : []),
                te ? section.exampleTe : section.example,
                te ? section.activityTe : section.activity,
                te ? section.safetyNoteTe : section.safetyNote,
              ]) ?? []),
            ].filter(Boolean).join('. ')} />
            {lesson?.estimatedMinutes && (
              <p className="lesson-meta">
                {te
                  ? `${lesson.estimatedMinutes} నిమిషాల సెమినార్ · ${lesson.audienceTe}`
                  : `${lesson.estimatedMinutes}-minute seminar · ${lesson.audience}`}
              </p>
            )}
          </header>
          <div className="topic-tutorial-layout">
            <nav className="topic-outline" aria-label={te ? 'ఈ పాఠంలోని విభాగాలు' : 'Sections in this lesson'}>
              <strong>{te ? 'ఈ పాఠంలో' : 'In this lesson'}</strong>
              <a href="#lesson-goals">{te ? 'మీరు నేర్చుకునేది' : "What you'll learn"}</a>
              {lesson?.sections.map((section, index) => (
                <a href={`#lesson-section-${index + 1}`} key={section.heading}>
                  {te ? section.headingTe : section.heading}
                </a>
              ))}
              <a href="#lesson-check">{te ? 'త్వరిత ప్రశ్న' : 'Quick check'}</a>
            </nav>
            <article className="topic-tutorial">
              <section className="lesson-block" id="lesson-goals">
                <h2>{te ? 'ఈ పాఠం తర్వాత మీరు' : "What you'll learn"}</h2>
                <ul>
                  {(te ? lesson?.goalsTe : lesson?.goals)?.map((goal) => (
                    <li key={goal}>{goal}</li>
                  ))}
                </ul>
              </section>
              {lesson?.image && (
                <figure className="topic-lesson-image">
                  <img
                    src={lesson.image.src}
                    alt={te ? lesson.image.altTe : lesson.image.alt}
                    loading="lazy"
                  />
                  <figcaption>
                    <span>{te ? lesson.image.captionTe : lesson.image.caption}</span>
                    <small>
                      {lesson.image.creditUrl ? (
                        <a href={lesson.image.creditUrl} target="_blank" rel="noreferrer">
                          {lesson.image.credit}
                        </a>
                      ) : (
                        lesson.image.credit
                      )}
                    </small>
                  </figcaption>
                </figure>
              )}
              {lesson?.sections.map((section, index) => (
                <section className="lesson-block" id={`lesson-section-${index + 1}`} key={section.heading}>
                  <h2>
                    {te ? section.headingTe : section.heading}
                    {section.duration && (
                      <span className="lesson-duration">{te ? section.durationTe : section.duration}</span>
                    )}
                  </h2>
                  <p>{te ? section.explanationTe : section.explanation}</p>
                  {(te ? section.pointsTe : section.points) && (
                    <ul className="lesson-points">
                      {(te ? section.pointsTe : section.points)?.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  )}
                  {section.formula && (
                    <pre className="lesson-formula">
                      <code>{section.formula}</code>
                    </pre>
                  )}
                  {section.table && (
                    <div className="lesson-table-wrap">
                      <table className="lesson-table">
                        <thead>
                          <tr>
                            {(te ? section.table.headersTe : section.table.headers).map((header) => (
                              <th key={header}>{header}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {(te ? section.table.rowsTe : section.table.rows).map((row, rowIndex) => (
                            <tr key={rowIndex}>
                              {row.map((cell, cellIndex) => (
                                <td key={cellIndex}>{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <div className="lesson-example">
                    <h3>{te ? 'సరళమైన ఉదాహరణ' : 'Simple example'}</h3>
                    <p>{te ? section.exampleTe : section.example}</p>
                  </div>
                  <div className="lesson-activity">
                    <h3>{te ? 'మీరు ప్రయత్నించండి' : 'Try it'}</h3>
                    <p>{te ? section.activityTe : section.activity}</p>
                  </div>
                  {section.safetyNote && (
                    <aside className="lesson-safety">
                      <strong>{te ? 'భద్రతా సూచన' : 'Safety'}</strong>
                      <p>{te ? section.safetyNoteTe : section.safetyNote}</p>
                    </aside>
                  )}
                  {section.interactiveDemo === 'streetlight' && (
                    <div className="lesson-demo">
                      <label>
                        <span>
                          {te ? 'పరిసర కాంతి' : 'Ambient light'}: <strong>{ambientLight}%</strong>
                        </span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={ambientLight}
                          onChange={(event) => setAmbientLight(Number(event.target.value))}
                        />
                      </label>
                      <div className="lesson-demo-status">
                        <span>
                          {te
                            ? ambientLight <= 40
                              ? 'చీకటి'
                              : 'వెలుతురు'
                            : ambientLight <= 40
                              ? 'Dark'
                              : 'Bright'}
                        </span>
                        <strong className={ambientLight <= 40 ? 'lesson-led on' : 'lesson-led'}>
                          {te
                            ? `LED ${ambientLight <= 40 ? 'ఆన్' : 'ఆఫ్'}`
                            : `LED ${ambientLight <= 40 ? 'ON' : 'OFF'}`}
                        </strong>
                      </div>
                      <small>
                        {te ? 'ఇది 40% ఉదాహరణ పరిమితిని ఉపయోగిస్తుంది.' : 'Illustrative threshold: 40% light.'}
                      </small>
                    </div>
                  )}
                  {section.interactiveDemo === 'thermostat' && (
                    <div className="lesson-demo">
                      <label>
                        <span>
                          {te ? 'గది ఉష్ణోగ్రత' : 'Room temperature'}: <strong>{temperatureC}°C</strong>
                        </span>
                        <input
                          type="range"
                          min="15"
                          max="55"
                          value={temperatureC}
                          onChange={(event) => setTemperatureC(Number(event.target.value))}
                        />
                      </label>
                      <label>
                        <span>
                          {te ? 'ప్రోగ్రామ్ చేసిన పరిమితి' : 'Programmed temperature limit'}:{' '}
                          <strong>{temperatureLimit}°C</strong>
                        </span>
                        <input
                          type="range"
                          min="15"
                          max="45"
                          value={temperatureLimit}
                          onChange={(event) => setTemperatureLimit(Number(event.target.value))}
                        />
                      </label>
                      <div className="lesson-demo-status">
                        <span>
                          {te
                            ? `ఇన్‌పుట్ ${temperatureC}°C · ${temperatureC > temperatureLimit ? 'చాలా వేడి' : 'తగినంత చల్లగా ఉంది'}`
                            : `Input ${temperatureC}°C · ${temperatureC > temperatureLimit ? 'Too hot' : 'Cool enough'}`}
                        </span>
                        <strong className={temperatureC > temperatureLimit ? 'lesson-led on' : 'lesson-led'}>
                          {te
                            ? `ఫ్యాన్ ${temperatureC > temperatureLimit ? 'ఆన్' : 'ఆఫ్'}`
                            : `Fan ${temperatureC > temperatureLimit ? 'ON' : 'OFF'}`}
                        </strong>
                      </div>
                      <small>
                        {te
                          ? 'ఉష్ణోగ్రత పరిమితిని మించినప్పుడు నియంత్రణ ప్రోగ్రామ్ ఫ్యాన్‌ను ఆన్ చేస్తుంది.'
                          : 'The controller switches the fan on when the temperature rises above the set limit.'}
                      </small>
                    </div>
                  )}
                  {section.interactiveDemo === 'obstacleRobot' && (
                    <div className="lesson-demo">
                      <label>
                        <span>
                          {te ? 'అడ్డంకి దూరం' : 'Distance from obstacle'}:{' '}
                          <strong>{obstacleDistance} cm</strong>
                        </span>
                        <input
                          type="range"
                          min="5"
                          max="100"
                          value={obstacleDistance}
                          onChange={(event) => setObstacleDistance(Number(event.target.value))}
                        />
                      </label>
                      <div className="lesson-demo-status">
                        <span>
                          {te
                            ? `సెన్సర్ ${obstacleDistance} సెం.మీ. · కంట్రోలర్ ${obstacleDistance < 20 ? 'అడ్డంకి దగ్గర' : 'దారి ఖాళీ'}`
                            : `Sensor ${obstacleDistance} cm · Controller ${obstacleDistance < 20 ? 'Obstacle close' : 'Path clear'}`}
                        </span>
                        <strong className={obstacleDistance < 20 ? 'lesson-led on' : 'lesson-led'}>
                          {te
                            ? `మోటార్ ${obstacleDistance < 20 ? 'ఆగి కుడికి తిరుగు' : 'ముందుకు వెళ్లు'}`
                            : `Motors ${obstacleDistance < 20 ? 'stop and turn right' : 'move forward'}`}
                        </strong>
                      </div>
                      <small>{te ? 'ఉదాహరణ పరిమితి: 20 సెం.మీ.' : 'Illustrative threshold: 20 cm.'}</small>
                    </div>
                  )}
                  {section.interactiveDemo === 'robotArm' && (
                    <div className="lesson-demo">
                      <label>
                        <span>
                          {te ? 'భుజం జాయింట్' : 'Shoulder joint'}: <strong>{shoulderAngle}°</strong>
                        </span>
                        <input
                          type="range"
                          min="0"
                          max="90"
                          value={shoulderAngle}
                          onChange={(event) => setShoulderAngle(Number(event.target.value))}
                        />
                      </label>
                      <label>
                        <span>
                          {te ? 'మోచేయి జాయింట్' : 'Elbow joint'}: <strong>{elbowAngle}°</strong>
                        </span>
                        <input
                          type="range"
                          min="0"
                          max="120"
                          value={elbowAngle}
                          onChange={(event) => setElbowAngle(Number(event.target.value))}
                        />
                      </label>
                      <div className="lesson-demo-status">
                        <span>
                          {te ? 'రెండు జాయింట్లు = 2 స్వతంత్ర కదలికలు' : 'Two joints = 2 independent movements'}
                        </span>
                        <strong className="lesson-led">
                          {te
                            ? `చేయి స్థానం ${shoulderAngle}° / ${elbowAngle}°`
                            : `Arm pose ${shoulderAngle}° / ${elbowAngle}°`}
                        </strong>
                      </div>
                      <small>
                        {te
                          ? 'ఇది సరళీకృత కోణ నమూనా; నిజమైన రోబోటిక్ చేతులు మరిన్ని జాయింట్లు కలిగి ఉండవచ్చు.'
                          : 'Simplified angle model; real robotic arms may have more joints.'}
                      </small>
                    </div>
                  )}
                </section>
              ))}
              {lesson?.slideOutline && (
                <details className="lesson-slide-outline">
                  <summary>
                    {te
                      ? `సెమినార్ కోసం ${lesson.slideOutline.length} స్లైడ్‌ల రూపరేఖ`
                      : `${lesson.slideOutline.length}-slide seminar outline`}
                  </summary>
                  <ol>
                    {(te ? (lesson.slideOutlineTe ?? lesson.slideOutline) : lesson.slideOutline).map(
                      (slide) => (
                        <li key={slide}>{slide}</li>
                      ),
                    )}
                  </ol>
                </details>
              )}
              {lesson?.quiz ? (
                <section className="lesson-block lesson-check" id="lesson-check">
                  <h2>
                    {te ? `${quizNumber}. ఇంటరాక్టివ్ క్విజ్` : `${quizNumber}. Interactive quiz`}
                    <span className="lesson-duration">{te ? '19–20 నిమిషాలు' : '19–20 min · 1 minute'}</span>
                  </h2>
                  <p className="quiz-progress">
                    {te
                      ? `${quizAnswered}/${quizQuestions.length} సమాధానాలు`
                      : `${quizAnswered}/${quizQuestions.length} answered`}
                  </p>
                  {quizQuestions.map((question, questionIndex) => {
                    const selected = quizAnswers[questionIndex]
                    return (
                      <fieldset className="quiz-question" key={question.question}>
                        <legend>
                          {questionIndex + 1}. {te ? question.questionTe : question.question}
                        </legend>
                        <div className="quiz-options">
                          {(te ? question.optionsTe : question.options).map((option, optionIndex) => (
                            <button
                              type="button"
                              className={selected === optionIndex ? 'quiz-option selected' : 'quiz-option'}
                              aria-pressed={selected === optionIndex}
                              key={option}
                              onClick={() =>
                                setQuizAnswers((previous) => {
                                  const next = [...previous]
                                  next[questionIndex] = optionIndex
                                  return next
                                })
                              }
                            >
                              {option}
                            </button>
                          ))}
                        </div>
                        {selected !== null && selected !== undefined && (
                          <p
                            className={
                              selected === question.answerIndex ? 'quiz-result correct' : 'quiz-result'
                            }
                            role="status"
                          >
                            {selected === question.answerIndex
                              ? te
                                ? 'సరైన సమాధానం!'
                                : 'Correct!'
                              : te
                                ? 'మళ్లీ ప్రయత్నించండి.'
                                : 'Try again.'}
                          </p>
                        )}
                      </fieldset>
                    )
                  })}
                  {quizAnswered === quizQuestions.length && (
                    <p className="quiz-score" role="status">
                      {te
                        ? `మీ స్కోరు: ${quizScore}/${quizQuestions.length}`
                        : `Your score: ${quizScore}/${quizQuestions.length}`}
                    </p>
                  )}
                  <button type="button" className="quiz-restart" onClick={() => setQuizAnswers([])}>
                    {te ? 'క్విజ్ మళ్లీ ప్రారంభించండి' : 'Restart quiz'}
                  </button>
                </section>
              ) : (
                <section className="lesson-block lesson-check" id="lesson-check">
                  <h2>{te ? 'త్వరిత ప్రశ్న' : 'Quick check'}</h2>
                  <p>{te ? lesson?.questionTe : lesson?.question}</p>
                  <details>
                    <summary>{te ? 'సమాధానం చూడండి' : 'Show answer'}</summary>
                    <p>{te ? lesson?.answerTe : lesson?.answer}</p>
                  </details>
                </section>
              )}
              {lesson?.resources && (
                <details className="lesson-slide-outline">
                  <summary>{te ? 'ఇంకా నేర్చుకోవడానికి వనరులు' : 'Recommended learning materials'}</summary>
                  <ul>
                    {(te ? (lesson.resourcesTe ?? lesson.resources) : lesson.resources).map((resource) => (
                      <li key={resource}>{resource}</li>
                    ))}
                  </ul>
                </details>
              )}
              <button
                type="button"
                onClick={() => void completeTopic()}
                disabled={completionBusy || topicCompleted}
              >
                {completionBusy
                  ? te
                    ? 'సేవ్ అవుతోంది…'
                    : 'Saving…'
                  : topicCompleted
                    ? te
                      ? 'పాఠం పూర్తయింది'
                      : 'Lesson completed'
                    : te
                      ? 'పాఠం పూర్తయిందని గుర్తించండి'
                      : 'Mark lesson complete'}
              </button>
            </article>
          </div>
        </>
      ) : (
        <p role="status">{te ? 'అంశం లోడ్ అవుతోంది…' : 'Loading topic…'}</p>
      )}
    </section>
  )
}

function Records({
  client,
  table,
  lang,
  title,
}: {
  client: SupabaseClient | null
  table: string
  lang: string
  title: string
}) {
  const [rows, setRows] = useState<Row[]>([]),
    [status, setStatus] = useState('Loading…'),
    [resourceMessage, setResourceMessage] = useState('')
  const load = useCallback(
    async (showLoading = false) => {
      if (!client) {
        setRows([])
        setStatus('Database unavailable')
        return
      }
      if (showLoading) setStatus('Loading…')
      const query = client.from(table).select('*')
      const r =
        table === 'team_members'
          ? await query.eq('publication_status', 'published').is('deleted_at', null).order('display_order', { ascending: true })
          : table === 'portal_schedule'
            ? await query.order('start_at', { ascending: true })
            : await query
      setRows((r.data ?? []) as Row[])
      setStatus(r.error?.message ?? '')
    },
    [client, table],
  )
  useEffect(() => {
    void load(true)
    if (table !== 'team_members') return
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void load()
    }
    window.addEventListener('focus', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    const timer = window.setInterval(refreshWhenVisible, 30_000)
    return () => {
      window.removeEventListener('focus', refreshWhenVisible)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
      window.clearInterval(timer)
    }
  }, [load, table])
  const [term, setTerm] = useState('')
  const [filter, setFilter] = useState('')
  const [now, setNow] = useState(Date.now)
  const schedule = table === 'portal_schedule',
    resources = table === 'portal_resources'
  const te = lang === 'te'
  const t = (en: string, tel: string) => (te ? tel : en)
  useEffect(() => {
    if (!schedule) return
    const timer = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [table, schedule])
  const labels: Record<string, string> = {
    upcoming: t('Upcoming', 'రాబోయేవి'),
    ongoing: t('Ongoing', 'జరుగుతున్నవి'),
    completed: t('Completed', 'పూర్తయినవి'),
    cancelled: t('Cancelled', 'రద్దయినవి'),
  }
  const session = (r: Row) =>
    String(r.status).toLowerCase() === 'cancelled' || r.cancelled === true
      ? 'cancelled'
      : Date.parse(String(r.start_at)) > now
        ? 'upcoming'
        : Date.parse(String(r.end_at)) <= now
          ? 'completed'
          : 'ongoing'
  const category = (r: Row) =>
    String(
      r.category ||
        String(r.storage_path || '')
          .split('.')
          .pop()
          ?.toUpperCase() ||
        'Other',
    )
  const slides: Row = {
    id: 'local-slides',
    title_en: 'Fundamentals of Electronics and Embedded Systems',
    title_te: 'ఎలక్ట్రానిక్స్ మరియు ఎంబెడెడ్ సిస్టమ్స్ ప్రాథమిక అంశాలు',
    category: 'Presentation',
    description_en: 'Explore the fundamentals in 39 slides.',
    description_te: '39 స్లైడ్లలో ప్రాథమిక అంశాలను తెలుసుకోండి.',
  }
  const data = resources ? [slides, ...rows] : rows
  const choices = schedule ? Object.keys(labels) : [...new Set(data.map(category))]
  const label = (key: string) =>
    schedule
      ? labels[key]
      : te
        ? (
            { Presentation: 'ప్రెజెంటేషన్', Other: 'ఇతర', Video: 'వీడియో', Document: 'పత్రం' } as Record<
              string,
              string
            >
          )[key] || key
        : key
  const visible = data.filter(
    (r) =>
      (!filter || (schedule ? session(r) : category(r)) === filter) &&
      (!term.trim() ||
        [r.title_en, r.title_te, r.description_en, r.description_te, label(category(r))]
          .join(' ')
          .toLowerCase()
          .includes(term.trim().toLowerCase())),
  )
  const date = (v: Row[string], opts: Intl.DateTimeFormatOptions) =>
    new Date(String(v)).toLocaleString(te ? 'te-IN' : 'en-IN', {
      timeZone: import.meta.env.VITE_SCHEDULE_TIMEZONE || 'Asia/Kolkata',
      ...opts,
    })
  const time = { hour: 'numeric', minute: '2-digit' } as const
  return (
    <section className={'tr-records ' + table}>
      <Banner
        icon={schedule ? CalendarDays : resources ? Library : Users}
        title={resources ? t('Explore Our Resources', 'మా అభ్యాస వనరులు') : title}
      >
        {schedule ? (
          <p>
            {t(
              'Find the date, time and venue for your next class or workshop.',
              'మీ తదుపరి తరగతి లేదా వర్క్‌షాప్ తేదీ, సమయం, వేదిక తెలుసుకోండి.',
            )}
          </p>
        ) : resources ? (
          <p>
            {t(
              'Explore lessons, practical guides and experiments at your own pace.',
              'మీకు నచ్చిన వేగంతో పాఠాలు, మార్గదర్శకాలు, ప్రయోగాలను అన్వేషించండి.',
            )}
          </p>
        ) : (
          <button type="button" onClick={() => void load(true)}>
            {t('Refresh', 'రిఫ్రెష్ చేయండి')}
          </button>
        )}
      </Banner>
      {(resources || schedule) && (
        <div className="tr-tools">
          {resources && (
            <div className="tr-search">
              <Search />
              <input
                type="search"
                aria-label={t('Search resources', 'వనరులను వెతకండి')}
                placeholder={t('Search resources', 'వనరులను వెతకండి')}
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
            </div>
          )}
          {['', ...choices].map((key) => (
            <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {key ? label(key) : schedule ? t('All sessions', 'అన్ని కార్యక్రమాలు') : t('All', 'అన్నీ')}
            </button>
          ))}
        </div>
      )}
      {resourceMessage && <p role="status">{resourceMessage}</p>}
      {status && <p role="status">{status === 'Loading…' ? t('Loading…', 'లోడ్ అవుతోంది…') : status}</p>}
      {!status && !visible.length && (
        <p className="portal-card" role="status">
          {filter || term
            ? t('No matches. Try a different filter.', 'ఫలితాలు లేవు. వేరే ఫిల్టర్ ప్రయత్నించండి.')
            : schedule
              ? t('No sessions have been announced yet.', 'ఇంకా కార్యక్రమాలు ప్రకటించలేదు.')
              : t('Nothing published yet.', 'ఇంకా సమాచారం లేదు.')}
        </p>
      )}
      <div className="tr-grid">
        {visible.map((r) => {
          const name = String(r['title_' + lang] || r.title_en || r.full_name || '')
          const state = schedule ? session(r) : ''
          const overnight =
            schedule && date(r.start_at, { dateStyle: 'short' }) !== date(r.end_at, { dateStyle: 'short' })
          return (
            <article className="portal-card" key={String(r.id)}>
              {schedule ? (
                <>
                  <div className="tr-date">
                    <strong>{date(r.start_at, { day: '2-digit' })}</strong>
                    {date(r.start_at, { month: 'short' })}
                  </div>
                  <div>
                    <span className={'tr-pill ' + state}>{labels[state]}</span>
                    <h2>{name}</h2>
                    <div className="tr-meta">
                      <span>
                        <CalendarDays />
                        {date(r.start_at, { dateStyle: 'full' })}
                      </span>
                      <span>
                        <Clock />
                        {date(r.start_at, time)} –{' '}
                        {date(r.end_at, overnight ? { dateStyle: 'medium', timeStyle: 'short' } : time)}
                      </span>
                      <span>
                        <MapPin />
                        {String(r.location || t('To be announced', 'త్వరలో ప్రకటిస్తాము'))}
                      </span>
                    </div>
                  </div>
                </>
              ) : resources ? (
                <>
                  <div className="tr-cover">
                    {r === slides ? (
                      <img src="/learning-resources/slides/slide-001.jpg" alt="" />
                    ) : (
                      <>
                        <FileText size={56} />
                        <b>{label(category(r))}</b>
                      </>
                    )}
                  </div>
                  <h2>{name}</h2>
                  <p>{String(r['description_' + lang] || r.description_en || '')}</p>
                  {r === slides && (
                    <div className="resource-actions">
                      <Link className="topic-card-action" to="/resources/presentation">
                        {t('Open presentation', 'ప్రెజెంటేషన్ తెరవండి')}
                      </Link>
                      <a
                        download
                        href="/learning-resources/fundamentals-of-electronics-and-embedded-systems.pdf"
                      >
                        {t('Download PDF', 'PDF డౌన్‌లోడ్')}
                      </a>
                    </div>
                  )}
                  {r.storage_path && (
                    <div className="resource-actions">
                      <Link
                        className="topic-card-action"
                        to={`/resources/view/${encodeURIComponent(String(r.id))}`}
                      >
                        {lang === 'te' ? 'వీక్షకుడిలో తెరవండి' : 'Open in viewer'}
                      </Link>
                      <button
                        type="button"
                        onClick={async () => {
                          setResourceMessage('')
                          const x = await client?.storage
                            .from('portal-resources')
                            .createSignedUrl(String(r.storage_path), 3600, { download: true })
                          if (x?.data) window.location.assign(x.data.signedUrl)
                          else setResourceMessage(x?.error?.message ?? 'Could not download this resource.')
                        }}
                      >
                        {lang === 'te' ? 'డౌన్‌లోడ్' : 'Download'}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {r.photo_path && client ? (
                    <img
                      className="team-profile-photo"
                      src={
                        client.storage.from('team-photos').getPublicUrl(String(r.photo_path)).data.publicUrl
                      }
                      alt={name}
                    />
                  ) : (
                    <Users size={44} />
                  )}
                  <h2>{name}</h2>
                  <b>{String(r['role_' + lang] || r.designation || '')}</b>
                  <p>{String(r['qualification_' + lang] || r.qualification || '')}</p>
                  <p>{String(r['biography_' + lang] || r.biography || '')}</p>
                </>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
function Admin({
  client,
  initialTable = 'portal_schools',
}: {
  client: SupabaseClient | null
  initialTable?: string
}) {
  const [table, setTable] = useState(initialTable),
    [rows, setRows] = useState<Row[]>([]),
    [msg, setMsg] = useState(''),
    [saving, setSaving] = useState(false)
  const activeTable = useRef(table)
  const [filter,setFilter] = useState('')
  const searchable = table === 'portal_students' || table === 'portal_schools'
  const visibleRows = !searchable || !filter ? rows : rows.filter(row => {
    const school = row.portal_schools as unknown as {name?:string} | {name?:string}[] | null
    const name = Array.isArray(school) ? school[0]?.name : school?.name
    return [row.name,row.student_name,row.email,name].some(v=>String(v ?? '').toLowerCase().includes(filter.toLowerCase()))
  })
  const fields: Record<string, string[]> = {
    portal_schools: ['name', 'status'],
    portal_students: ['status'],
    portal_student_feedback: [],
    portal_topics: ['title_en', 'description_en', 'published'],
    portal_schedule: ['title_en', 'start_at', 'end_at', 'location', 'published'],
    portal_resources: ['title_en', 'category', 'published'],
    team_members: [
      'full_name',
      'designation',
      'qualification',
      'biography',
      'display_order',
      'publication_status',
    ],
  }
  async function load(): Promise<string | null> {
    if (!client) {
      setRows([])
      const message = 'Database unavailable. Check the Supabase configuration and connection.'
      setMsg(message)
      return message
    }
    if (table === 'progress') return null
    if (searchable) {
      const all: Row[] = []
      const key = table === 'portal_students' ? 'user_id' : 'id'
      while (true) {
        const {data,error,count} = await client.from(table)
          .select(table === 'portal_students' ? '*, portal_schools(name,status)' : '*', {count:'exact'})
          .order(key).range(all.length,all.length+499)
        if (error) { setMsg(error.message); return error.message }
        if (!data?.length) break
        all.push(...data as unknown as Row[])
        if (count != null && all.length >= count) break
      }
      if (activeTable.current === table) setRows(all)
      return null
    }
    const query = client
      .from(table)
      .select(table === 'portal_students' ? '*, portal_schools(name,status)' : '*')
    const r =
      table === 'portal_student_feedback'
        ? await query.order('created_at', { ascending: false })
        : await query
    if (activeTable.current !== table) return null
    setRows((r.data ?? []) as unknown as Row[])
    if (r.error) {
      const message = `Could not load ${table}: ${r.error.message}`
      setMsg(message)
      return message
    }
    return null
  }
  useEffect(() => {
    setMsg('')
    void load()
    if (table !== 'portal_students' && table !== 'portal_schools') return
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void load()
    }
    window.addEventListener('focus', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    const timer = window.setInterval(refreshWhenVisible, 30_000)
    return () => {
      window.removeEventListener('focus', refreshWhenVisible)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
      window.clearInterval(timer)
    }
  }, [table, client])
  async function save(e: FormEvent<HTMLFormElement>, row?: Row) {
    e.preventDefault()
    if (!client) {
      setMsg('Save failed: database unavailable. Check the Supabase configuration and connection.')
      return
    }
    setSaving(true)
    setMsg('Saving…')
    try {
      const f = new FormData(e.currentTarget),
        data: Row = {}
      for (const k of fields[table]) {
        const v = String(f.get(k) ?? '')
        data[k] =
          k === 'published' || k === 'is_break'
            ? v === 'true'
            : k === 'class' || k === 'duration_minutes' || k === 'sort_order' || k === 'display_order'
              ? Number(v.trim() || '0')
              : k.endsWith('_at')
                ? new Date(v).toISOString()
                : v
      }
      if (!row) {
        if (table === 'portal_topics') {
          data.title_te = data.title_en
          data.description_te = data.description_en
        } else if (table === 'portal_schedule' || table === 'portal_resources') {
          data.title_te = data.title_en
        } else if (table === 'team_members') {
          data.role_te = data.designation ?? ''
          data.qualification_te = data.qualification ?? ''
          data.biography_te = data.biography ?? ''
        }
      }
      if (
        table === 'portal_schedule' &&
        new Date(String(data.end_at)).getTime() <= new Date(String(data.start_at)).getTime()
      ) {
        setMsg('Save failed: the end date and time must be later than the start date and time.')
        return
      }
      if (table === 'team_members') {
        const photo = f.get('photo')
        if (photo instanceof File && photo.size > 0) {
          if (photo.size > 5242880 || !['image/jpeg', 'image/png', 'image/webp'].includes(photo.type)) {
            setMsg('Save failed: choose a JPG, PNG or WebP team photo up to 5 MB.')
            return
          }
          const path = `hosts/${crypto.randomUUID()}-${photo.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`
          const upload = await client.storage.from('team-photos').upload(path, photo)
          if (upload.error) {
            setMsg(`Photo upload failed: ${upload.error.message}`)
            return
          }
          data.photo_path = path
        }
      }
      if (table === 'portal_resources' && !row) {
        const file = f.get('file')
        const extension = file instanceof File ? (file.name.toLowerCase().split('.').pop() ?? '') : ''
        const supportedTypes = [
          '',
          'application/pdf',
          'application/vnd.ms-powerpoint',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'application/octet-stream',
        ]
        const extensionAllowed =
          (extension === 'pdf' &&
            file instanceof File &&
            (file.type === 'application/pdf' || file.type === '')) ||
          (['ppt', 'pptx'].includes(extension) &&
            file instanceof File &&
            [
              'application/vnd.ms-powerpoint',
              'application/vnd.openxmlformats-officedocument.presentationml.presentation',
              'application/octet-stream',
              '',
            ].includes(file.type))
        if (
          !(file instanceof File) ||
          file.size > 10485760 ||
          !extensionAllowed ||
          !supportedTypes.includes(file.type)
        ) {
          setMsg('Save failed: choose a PDF or PowerPoint file up to 10 MB.')
          return
        }
        const safeFilename = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
        const path = `resources/${crypto.randomUUID()}-${safeFilename}`
        const u = await client.storage.from('portal-resources').upload(path, file)
        if (u.error) {
          setMsg(`File upload failed: ${u.error.message}`)
          return
        }
        data.storage_path = path
      }
      const key = table === 'portal_students' ? 'user_id' : 'id'
      const r = row
        ? await client.from(table).update(data).eq(key, row[key]).select(key)
        : await client.from(table).insert(data).select(key)
      if (r.error) {
        setMsg(`Save failed: ${r.error.message}`)
        return
      }
      if (!r.data?.length) {
        setMsg('Save failed: no database row was changed. Check your admin access and try again.')
        return
      }
      const refreshError = await load()
      const savedMessage =
        table === 'team_members'
          ? row
            ? 'Team member updated successfully.'
            : 'Team member saved successfully.'
          : row
            ? 'Record updated successfully.'
            : 'Record saved successfully.'
      const visibilityNote =
        table === 'team_members' && data.publication_status !== 'published'
          ? ` This profile is ${String(data.publication_status)} and will not appear publicly until its status is Published.`
          : ''
      setMsg(
        refreshError
          ? `Saved successfully, but the list could not refresh: ${refreshError}`
          : `${savedMessage}${visibilityNote}`,
      )
    } catch (error) {
      setMsg(`Save failed: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      setSaving(false)
    }
  }
  function editor(row?: Row) {
    const joinedSchool = row?.portal_schools as
      { name?: string; status?: string } | Array<{ name?: string; status?: string }> | null | undefined
    const studentSchool = Array.isArray(joinedSchool) ? joinedSchool[0] : joinedSchool
    return (
      <form
        className="portal-card"
        key={String(row?.id ?? row?.user_id ?? 'new')}
        onSubmit={(e) => void save(e, row)}
      >
        {row &&
          (table === 'portal_students' ? (
            <div className="admin-student-summary">
              <strong>{String(row.student_name ?? 'Student')}</strong>
              <span>
                Class {String(row.class ?? '—')} · Section {String(row.section ?? '—')}
              </span>
              <span>Email: {String(row.email ?? '—')}</span>
              <span>School: {String(studentSchool?.name ?? 'School name unavailable')}</span>
              <small>
                School approval: {String(studentSchool?.status ?? 'unknown')} · ID:{' '}
                {String(row.school_id ?? '—')}
              </small>
            </div>
          ) : (
            <p>{String(row.email ?? row.name ?? row.id ?? '')}</p>
          ))}
        {fields[table].map((k) => (
          <label key={k}>
            {k.replaceAll('_', ' ')}
            {['status', 'published', 'publication_status', 'is_break'].includes(k) ? (
              <select
                name={k}
                defaultValue={String(
                  row?.[k] ??
                    (k === 'status' ? 'pending' : k === 'published' || k === 'is_break' ? 'false' : 'draft'),
                )}
              >
                {(k === 'status'
                  ? ['pending', 'approved', 'rejected']
                  : k === 'published' || k === 'is_break'
                    ? ['false', 'true']
                    : ['draft', 'published', 'archived']
                ).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            ) : (
              <input
                name={k}
                required={
                  table === 'team_members'
                    ? k === 'full_name'
                    : !['location', 'category', 'biography', 'designation'].includes(k)
                }
                type={k === 'display_order' ? 'number' : k.endsWith('_at') ? 'datetime-local' : 'text'}
                min={k === 'display_order' ? 0 : undefined}
                defaultValue={
                  k.endsWith('_at') && row?.[k]
                    ? String(row[k]).slice(0, 16)
                    : k === 'display_order'
                      ? String(row?.[k] ?? 0)
                      : String(row?.[k] ?? '')
                }
              />
            )}
          </label>
        ))}
        {table === 'portal_resources' && !row && (
          <label>
            File
            <input
              name="file"
              type="file"
              accept=".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
              required
            />
          </label>
        )}
        {table === 'team_members' && (
          <label>
            Host photograph
            <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
          </label>
        )}
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        {row && (
          <button
            type="button"
            onClick={async () => {
              const prompt =
                table === 'portal_students'
                  ? 'Remove this student portal record? The student login account will remain.'
                  : table === 'portal_schools'
                    ? 'Remove this school? It can only be removed when no student records are linked to it.'
                    : 'Remove this record?'
              if (!confirm(prompt)) return
              if (table === 'portal_schools') {
                const linkedStudents = await client
                  ?.from('portal_students')
                  .select('user_id', { count: 'exact', head: true })
                  .eq('school_id', String(row.id))
                if (linkedStudents?.error) {
                  setMsg(`Could not check linked students: ${linkedStudents.error.message}`)
                  return
                }
                if ((linkedStudents?.count ?? 0) > 0) {
                  setMsg(
                    `Cannot remove this school: ${linkedStudents?.count} student record(s) are linked. Remove or reassign those student records first.`,
                  )
                  return
                }
              }
              const key = table === 'portal_students' ? 'user_id' : 'id'
              const r = await client?.from(table).delete().eq(key, row[key])
              if (r?.error)
                setMsg(
                  table === 'portal_schools' && r.error.code === '23503'
                    ? 'Cannot remove this school because student records are linked to it. Remove or reassign those student records first.'
                    : r.error.message,
                )
              else {
                if (table === 'portal_resources' && row.storage_path) {
                  const removed = await client?.storage
                    .from('portal-resources')
                    .remove([String(row.storage_path)])
                  if (removed?.error) {
                    setMsg('Record removed; file cleanup failed: ' + removed.error.message)
                    return
                  }
                }
                await load()
              }
            }}
          >
            Remove
          </button>
        )}
      </form>
    )
  }
  return (
    <>
      <h1 className="tr-admin">
        <Logo />
        Super Admin
      </h1>
      <div className="admin-management-toolbar">
        <label>
          Manage
          <select value={table} onChange={(e) => {activeTable.current=e.target.value; setRows([]); setFilter(''); setTable(e.target.value)}}>
            <option value="progress">Student Progress</option>
            {Object.keys(fields).map((k) => (
              <option key={k} value={k}>{k === 'team_members' ? 'Our Team Update' : k}</option>
            ))}
          </select>
        </label>
        {table !== 'progress' && <button type="button" onClick={()=>{activeTable.current='progress';setRows([]);setFilter('');setTable('progress')}}>Student Progress</button>}
        {table !== 'progress' && <button
          type="button"
          onClick={() => {
            setMsg('Refreshing…')
            void load().then((loadError) => setMsg(loadError ?? 'List refreshed.'))
          }}
        >
          Refresh list
        </button>}
      </div>
      {table === 'progress' && <AdminProgress client={client}/>}
      {searchable && <>
        <AdminSearch key={table} label={table === 'portal_students' ? 'Student name, email or school name' : 'School name'} onSearch={setFilter}/>
        {filter && <p role="status">{visibleRows.length ? visibleRows.length+' matches' : 'No matches found.'}</p>}
      </>}
      <p
        className={/failed|could not|unavailable/i.test(msg) ? 'portal-error' : 'portal-status'}
        role="status"
        aria-live="polite"
      >
        {msg}
      </p>
      {table !== 'progress' && table !== 'portal_students' && table !== 'portal_student_feedback' && editor()}
      {(table === 'portal_students' || table === 'portal_schools') && rows.length === 0 && (
        <p className="portal-card">
          {table === 'portal_students'
            ? 'No student registrations are visible. Refresh the list and confirm the student registration trigger migration has been applied.'
            : 'No schools are registered yet.'}
        </p>
      )}
      {table === 'portal_student_feedback' && rows.length === 0 && (
        <p className="portal-card">No feedback has been submitted yet.</p>
      )}
      {visibleRows.map((r) =>
        table === 'portal_student_feedback' ? (
          <article className="portal-card" key={String(r.id)}>
            <p className="eyebrow">{String(r.category ?? 'Feedback').replaceAll('_', ' ')}</p>
            <p>{String(r.message ?? '')}</p>
            <time dateTime={String(r.created_at)}>
              {r.created_at ? new Date(String(r.created_at)).toLocaleString() : ''}
            </time>
            <button
              type="button"
              onClick={async () => {
                if (!client || !confirm('Remove this feedback? This cannot be undone.')) return
                setMsg('Removing feedback…')
                const result = await client
                  .from('portal_student_feedback')
                  .delete()
                  .eq('id', String(r.id))
                  .select('id')
                if (result.error) {
                  setMsg(`Could not remove feedback: ${result.error.message}`)
                  return
                }
                if (!result.data?.length) {
                  setMsg('Could not remove feedback: no record was deleted. Check Super Admin access.')
                  return
                }
                await load()
                setMsg('Feedback removed.')
              }}
            >
              Remove
            </button>
          </article>
        ) : (
          editor(r)
        ),
      )}
    </>
  )
}
