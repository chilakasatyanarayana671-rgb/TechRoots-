import { ReadAloud } from './ReadAloud'
import { Logo } from './PortalDesign'
import { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Brain, Eye, Search, X, Zap } from 'lucide-react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { StudentId, loadProgress, type LocalTopicProgress } from '../lib/studentProgress'

type Topic = {
  id: string
  title_en: string
  title_te: string
  description_en: string
  description_te: string
  published: boolean
}

export function StudentDashboard({
  client,
  language,
  onContinue,
}: {
  client: SupabaseClient
  language: 'en' | 'te'
  onContinue: () => void
}) {
  const student = useContext(StudentId)
  const te = language === 'te'
  const [topics, setTopics] = useState<Topic[]>([])
  const [progress, setProgress] = useState<Record<string, LocalTopicProgress>>({})
  const [error, setError] = useState('')
  const [searchText, setSearchText] = useState('')
  const [topicFilter, setTopicFilter] = useState<'all' | 'ready' | 'completed'>('all')

  useEffect(() => {
    let live = true
    void (async () => {
      const topicsResult = await client
        .from('portal_topics')
        .select('id,title_en,title_te,description_en,description_te,published')
        .eq('published', true)
        .order('title_en')
      if (!live) return
      if (topicsResult.error) setError(topicsResult.error.message)
      setTopics((topicsResult.data ?? []) as Topic[])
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
  const remaining = Math.max(topics.length - completed, 0)
  const percentage = topics.length ? Math.round((completed / topics.length) * 100) : 0
  const normalizedSearch = searchText.trim().toLowerCase()
  const filteredTopics = topics.filter((topic) => {
    const isComplete = Boolean(progress[topic.id]?.completed)
    const title = te ? topic.title_te : topic.title_en
    const description = te ? topic.description_te : topic.description_en
    const matchesFilter =
      topicFilter === 'all' ||
      (topicFilter === 'completed' && isComplete) ||
      (topicFilter === 'ready' && !isComplete)
    return matchesFilter && `${title} ${description}`.toLowerCase().includes(normalizedSearch)
  })
  return (
    <div className="student-dashboard">
      <section className="welcome-panel">
        <div>
          <p className="eyebrow">{te ? 'అందరికీ ఉచిత అభ్యాసం' : 'Free learning for everyone'}</p>
          <h1>
            {te ? (
              'సాంకేతికతను అన్వేషించండి. చేస్తూ నేర్చుకోండి.'
            ) : (
              <>
                Discover Technology.
                <br />
                Learn by Doing.
              </>
            )}
          </h1>
          <p>
            {te
              ? 'పాఠాలు, ప్రయోగాలతో ఎలక్ట్రానిక్స్, సెన్సర్లు, ఎంబెడెడ్ సిస్టమ్స్, రోబోటిక్స్ నేర్చుకోండి. లాగిన్ అవసరం లేదు.'
              : 'Explore electronics, sensors, embedded systems and robotics through interactive lessons and practical experiments. No login needed.'}
          </p>
          <div className="tr-actions">
            <a href="#curriculum">{te ? 'నేర్చుకోవడం ప్రారంభించండి' : 'Start Learning'}</a>
            <Link to="/virtual-lab">{te ? 'వర్చువల్ ల్యాబ్' : 'Explore Virtual Lab'}</Link>
            <Link to="/resources">{te ? 'వనరులు' : 'View Resources'}</Link>
          </div>
        </div>
        <div className="tr-flow">
          <Logo size={80} />
          <div className="sense-flow" aria-label="Sense Think Act">
            <span className="sense-stage">
              <Eye aria-hidden="true" />
              <strong>{te ? 'గుర్తించు' : 'Sense'}</strong>
            </span>
            <b aria-hidden="true">→</b>
            <span className="sense-stage">
              <Brain aria-hidden="true" />
              <strong>{te ? 'ఆలోచించు' : 'Think'}</strong>
            </span>
            <b aria-hidden="true">→</b>
            <span className="sense-stage">
              <Zap aria-hidden="true" />
              <strong>{te ? 'చర్య' : 'Act'}</strong>
            </span>
          </div>
        </div>
      </section>

      {error && (
        <p className="portal-error" role="alert">
          {error}
        </p>
      )}

      <section className="learning-overview" aria-label={te ? 'అభ్యాస సమాచారం' : 'Learning overview'}>
        <article>
          <strong>{topics.length}</strong>
          <span>{te ? 'అంశాలు' : 'Topics'}</span>
        </article>
        <article>
          <strong>{completed}</strong>
          <span>{te ? 'పూర్తయ్యాయి' : 'Completed'}</span>
        </article>
        <article>
          <strong>{remaining}</strong>
          <span>{te ? 'మిగిలాయి' : 'Remaining'}</span>
        </article>
        <article>
          <strong>{percentage}%</strong>
          <span>{te ? 'పురోగతి' : 'Progress'}</span>
        </article>
        <div className="learning-progress">
          <button className="tr-continue" onClick={onContinue}>
            {te ? 'నా పురోగతి' : 'My Progress'}
          </button>
          <div className="learning-progress-label">
            <strong>{te ? 'మీ అభ్యాస పురోగతి' : 'Your learning progress'}</strong>
            <span>
              {completed} / {topics.length} {te ? 'పూర్తయ్యాయి' : 'topics complete'}
            </span>
          </div>
          <div
            className="learning-progress-track"
            role="progressbar"
            aria-label={te ? 'అభ్యాస పురోగతి' : 'Learning progress'}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percentage}
          >
            <span style={{ width: `${percentage}%` }} />
          </div>
        </div>
      </section>

      <section>
        <div className="section-heading">
          <div>
            <p className="eyebrow">{te ? 'మీ తదుపరి పాఠాన్ని కనుగొనండి' : 'Keep moving forward'}</p>
            <h2>{te ? 'పాఠ్యాంశ విషయాలు' : 'Curriculum topics'}</h2>
          </div>
        </div>
        <div id="curriculum" className="topic-explorer">
          <label className="topic-search">
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder={te ? 'అంశాలను వెతకండి…' : 'Search topics…'}
              aria-label={te ? 'పాఠ్యాంశాలను వెతకండి' : 'Search curriculum topics'}
            />
            {searchText && (
              <button
                type="button"
                className="topic-search-clear"
                aria-label={te ? 'వెతుకులాటను తొలగించండి' : 'Clear topic search'}
                onClick={() => setSearchText('')}
              >
                <X size={17} aria-hidden="true" />
              </button>
            )}
          </label>
          <div
            className="topic-filters"
            role="group"
            aria-label={te ? 'పాఠ్యాంశాలను వడపోసే ఎంపికలు' : 'Filter curriculum topics'}
          >
            <button
              type="button"
              className={topicFilter === 'all' ? 'topic-filter active' : 'topic-filter'}
              aria-pressed={topicFilter === 'all'}
              onClick={() => setTopicFilter('all')}
            >
              {te ? 'అన్నీ' : 'All'} <span>{topics.length}</span>
            </button>
            <button
              type="button"
              className={topicFilter === 'ready' ? 'topic-filter active' : 'topic-filter'}
              aria-pressed={topicFilter === 'ready'}
              onClick={() => setTopicFilter('ready')}
            >
              {te ? 'ప్రారంభించాల్సినవి' : 'Ready'} <span>{topics.length - completed}</span>
            </button>
            <button
              type="button"
              className={topicFilter === 'completed' ? 'topic-filter active' : 'topic-filter'}
              aria-pressed={topicFilter === 'completed'}
              onClick={() => setTopicFilter('completed')}
            >
              {te ? 'పూర్తయ్యాయి' : 'Completed'} <span>{completed}</span>
            </button>
          </div>
          <p className="topic-result-count" role="status" aria-live="polite">
            {te
              ? `${filteredTopics.length} / ${topics.length} అంశాలు చూపబడుతున్నాయి`
              : `Showing ${filteredTopics.length} of ${topics.length} topics`}
          </p>
        </div>
        <div className="topic-grid">
          {filteredTopics.map((topic) => {
            const completedTopic = progress[topic.id]?.completed
            const topicTitle = te
              ? topic.title_te.replace(/^నమూనా:\s*/, '')
              : topic.title_en.replace(/^Sample:\s*/i, '')
            return (
              <article className="topic-card" key={topic.id}>
                <span className={completedTopic ? 'completion completed' : 'completion'}>
                  {completedTopic ? (te ? 'పూర్తైంది' : 'Completed') : te ? 'సిద్ధంగా ఉంది' : 'Ready'}
                </span>
                <h3>{topicTitle}</h3>
                <p>{te ? topic.description_te : topic.description_en}</p>
                <ReadAloud course={topic.title_en} te={te} title={topicTitle} text={() => [topicTitle, te ? topic.description_te : topic.description_en].filter(Boolean).join('. ')} />
                <Link className="topic-card-action" to={`/topic/${topic.id}`}>
                  {completedTopic ? (te ? 'మళ్లీ చదవండి' : 'Review') : te ? 'ప్రారంభించండి' : 'Start topic'}
                </Link>
              </article>
            )
          })}
          {!topics.length && (
            <p>{te ? 'ఇంకా అంశాలు ప్రచురించబడలేదు.' : 'No curriculum topics have been published yet.'}</p>
          )}
          {topics.length > 0 && !filteredTopics.length && (
            <div className="topic-empty-state">
              <Search size={25} aria-hidden="true" />
              <strong>{te ? 'సరిపోలే అంశాలు కనబడలేదు' : 'No topics match your search'}</strong>
              <p>
                {te
                  ? 'మరొక పదంతో వెతకండి లేదా అన్ని అంశాలను చూడండి.'
                  : 'Try another search or reset your filters to see every topic.'}
              </p>
              <button
                type="button"
                className="topic-empty-state-button"
                onClick={() => {
                  setSearchText('')
                  setTopicFilter('all')
                }}
              >
                {te ? 'అన్ని అంశాలను చూపించు' : 'Show all topics'}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
