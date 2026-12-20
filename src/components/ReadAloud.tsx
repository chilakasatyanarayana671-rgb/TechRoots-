import { fullTelugu } from '../data/fullTelugu'
import { narration } from '../data/teNarration'
import { playTelugu } from './teluguVoice'
import { useEffect, useRef, useState } from 'react'
import { Mic, Square, Pause } from 'lucide-react'
import './read-aloud.css'

let stopCurrent: (() => void) | undefined

export function TeluguIntro() {
  const ref = useRef<HTMLAudioElement>(null)
  const [failed, setFailed] = useState(false)
  const [pause] = useState(() => () => ref.current?.pause())
  function release() {
    if (stopCurrent === pause) stopCurrent = undefined
  }
  useEffect(() => {
    const audio = ref.current
    return () => {
      if (stopCurrent === pause) stopCurrent = undefined
      audio?.pause()
    }
  }, [pause])
  return <section className="tr-intro-te" lang="te" aria-label="ఎలక్ట్రానిక్స్ పరిచయం">
    <strong>ఎలక్ట్రానిక్స్ పరిచయం వినండి</strong>
    <audio ref={ref} controls preload="none" aria-label="టెక్‌రూట్స్ తెలుగు పరిచయం"
      src="/audio/techroots-intro-te.mp3"
      onPlay={e => {
        const player = e.currentTarget
        if (player.paused) return
        if (stopCurrent !== pause) stopCurrent?.()
        stopCurrent = pause
      }}
      onPause={release} onEnded={release}
      onError={() => { release(); setFailed(true) }}
    />
    {failed && <span role="alert">ఆడియో తెరవలేదు. పేజీని మళ్లీ లోడ్ చేయండి.</span>}
    <details>
      <summary>చదవండి</summary>
      <p>నమస్కారం పిల్లలూ! టెక్‌రూట్స్‌కు స్వాగతం. ఈ రోజు మనం ఎలక్ట్రానిక్స్ గురించి తెలుసుకుందాం. మన ఇంట్లో ఉపయోగించే ఫ్యాన్, టీవీ, మొబైల్ ఫోన్ ఎలా పనిచేస్తాయో ఎప్పుడైనా ఆలోచించారా?</p>
      <p>ఒక చిన్న సెన్సార్ మన చుట్టూ జరిగే మార్పులను గుర్తిస్తుంది. కంట్రోలర్ ఆ సమాచారాన్ని విశ్లేషించి నిర్ణయం తీసుకుంటుంది. యాక్చుయేటర్ ఆ నిర్ణయానికి అనుగుణంగా పనిచేస్తుంది. ఇప్పుడు మనం ఒక చిన్న ప్రయోగం ద్వారా దీన్ని అర్థం చేసుకుందాం.</p>
    </details>
  </section>
}

export function ReadAloud({ te, title, text, course }: { te: boolean; title: string; text: () => string; course?: string }) {
  const slug = !course ? '' : /basic electronics/i.test(course) ? 'electronics'
    : /sensors?.*controllers?.*actuators?/i.test(course) ? 'sensors'
    : /embedded systems?/i.test(course) ? 'embedded'
    : /robotics|robot/i.test(course) ? 'robotics' : ''
  if (te && narration[slug]?.length) return <LessonPlayer key={slug} tracks={narration[slug]} />
  return <SpeechReader te={te} title={title} text={te && fullTelugu[slug] ? () => fullTelugu[slug] : text} whole={!!(te && fullTelugu[slug])} />
}

function LessonPlayer({ tracks }: { tracks: {title:string;url:string}[] }) {
  const ref = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [index, setIndex] = useState(0)
  const [error, setError] = useState('')
  const [pause] = useState(() => () => ref.current?.pause())
  useEffect(() => {
    const el = ref.current
    return () => {
      if (stopCurrent === pause) stopCurrent = undefined
      el?.pause()
    }
  }, [pause])
  function start(n: number) {
    const el = ref.current
    if (!el || !tracks[n]) return
    setError('')
    setIndex(n)
    el.src = tracks[n].url
    void el.play().catch(e => {
      if (e.name !== 'AbortError') setError('వినడానికి ప్లే నొక్కండి.')
    })
  }
  return <section className="tr-intro-te" lang="te" aria-label="తెలుగు పాఠం">
    <div className="tr-reader">
      <button type="button" data-playing={playing} onClick={()=>{
        const el=ref.current
        if (!el) return
        if (!el.paused) return el.pause()
        if (el.ended) return start(0)
        setError('')
        void el.play().catch(()=>setError('వినడానికి ప్లే నొక్కండి.'))
      }}>
        {playing ? <Pause size={22} aria-hidden="true"/> : <Mic size={22} aria-hidden="true"/>}
        {playing ? 'విరామం' : 'పూర్తి పాఠం వినండి'}
      </button>
      {index > 0 && <button type="button" onClick={()=>start(0)}>మొదటి నుంచి</button>}
    </div>
    <strong aria-live="polite">పాఠం వినండి · {index+1} / {tracks.length}</strong>
    <select aria-label="విభాగాన్ని ఎంచుకోండి" style={{width:'100%',minWidth:0,color:'#14335a',background:'#fff',padding:10,borderRadius:8}}
      value={index} onChange={e=>start(Number(e.target.value))}>
      {tracks.map((t,n)=><option key={t.url} value={n}>{n+1}. {t.title}</option>)}
    </select>
    <audio ref={ref} controls preload="none" src={tracks[0].url}
      aria-label={tracks[index].title}
      onPlay={e=>{
        if (e.currentTarget.paused) return
        if (stopCurrent !== pause) stopCurrent?.()
        stopCurrent = pause
        setPlaying(true)
        setError('')
      }}
      onPause={()=>{ setPlaying(false); if (stopCurrent === pause) stopCurrent = undefined }}
      onEnded={()=>{ setPlaying(false); if (index+1 < tracks.length) start(index+1) }}
      onError={()=>{setPlaying(false); setError('ఆడియో లోడ్ కాలేదు. మళ్లీ ప్రయత్నించండి.')}}
    />
    {error && <span role="status">{error}</span>}
  </section>
}

function SpeechReader({ te, title, text, whole }: { whole: boolean; te: boolean; title: string; text: () => string }) {
  const [speed, setSpeed] = useState(1)
  const [preferred, setPreferred] = useState('')
  const [options, setOptions] = useState<SpeechSynthesisVoice[]>([])
  useEffect(() => {
    const engine = window.speechSynthesis
    if (!te || !engine) return
    function refresh() {
      setOptions(engine.getVoices().filter(v => /^te([-_]|$)/i.test(v.lang))
        .sort((a,b) => Number(/natural|neural|enhanced/i.test(b.name)) - Number(/natural|neural|enhanced/i.test(a.name))))
    }
    refresh()
    engine.addEventListener('voiceschanged', refresh)
    return () => engine.removeEventListener('voiceschanged', refresh)
  }, [te])
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState('')
  const [owner] = useState(() => ({ stop: undefined as (() => void) | undefined }))
  useEffect(() => {
    setError('')
    return () => owner.stop?.()
  }, [owner, te, title])

  function toggle() {
    const wasPlaying = !!owner.stop
    stopCurrent?.()
    if (wasPlaying) return
    setError('')
    const synth = window.speechSynthesis
    if (!te && (!synth || !window.SpeechSynthesisUtterance)) {
      setError(te ? 'ఈ బ్రౌజర్‌లో చదివి వినిపించే సదుపాయం లేదు.' : 'Read aloud is unavailable in this browser.')
      return
    }
    let content = text().normalize('NFC').replace(/\s+/g, ' ').trim()
    if (te) {
      const words: Record<string,string> = {
        LED: 'ఎల్ ఈ డీ', DC: 'డీ సీ', AC: 'ఏ సీ', CPU: 'సీ పీ యూ',
        USB: 'యూ ఎస్ బీ', IoT: 'ఐ ఓ టీ', ESP32: 'ఈ ఎస్ పీ ముప్పై రెండు',
        GPIO: 'జీ పీ ఐ ఓ', PWM: 'పీ డబ్ల్యూ ఎమ్', LCD: 'ఎల్ సీ డీ',
      }
      content = content.replace(/\b(LED|DC|AC|CPU|USB|IoT|ESP32|GPIO|PWM|LCD)\b/g, key => words[key])
        .replace(/([.!?।])(?:\s*[.।])+(?=\s|$)/gu, '$1')
    }
    const parts: string[] = []
    let phrase = ''
    for (const word of content.split(' ')) {
      if (phrase && phrase.length + word.length > 145) {
        parts.push(phrase)
        phrase = ''
      }
      phrase += (phrase ? ' ' : '') + word
      if (/[.!?।]$/u.test(word)) { parts.push(phrase); phrase = '' }
    }
    if (phrase) parts.push(phrase)
    if (!parts.length) return
    const lang = te ? 'te-IN' : 'en-IN'
    let closeAudio: (() => void) | undefined
    let timer: number | undefined
    let fallback = false
    const voices = synth?.getVoices() ?? []
    const voice = te
      ? preferred === 'basic' ? undefined : options.find(v => v.voiceURI === preferred) ?? options[0]
      : voices.find(v => v.lang.replace('_','-').toLowerCase() === lang.toLowerCase())
      ?? voices.find(v => v.lang.split(/[-_]/)[0].toLowerCase() === lang.slice(0,2))
    function finish() {
      if (stopCurrent !== stop) return
      clearTimeout(timer)
      stopCurrent = owner.stop = undefined
      setPlaying(false)
    }
    function stop() {
      finish()
      if (closeAudio) closeAudio()
      else synth?.cancel()
    }
    function failed() {
      if (stopCurrent !== stop) return
      finish()
      setError(te ? 'తెలుగు ఆడియో ప్రారంభం కాలేదు. మళ్లీ ప్రయత్నించండి.' : 'Could not play audio. Check your device’s speech voices.')
    }
    function backup() {
      if (stopCurrent !== stop || fallback) return
      fallback = true
      clearTimeout(timer)
      synth?.cancel()
      try { closeAudio = playTelugu(parts, speed, finish, failed) } catch { failed() }
    }
    function next() {
      if (stopCurrent !== stop) return
      const part = parts[0]
      if (!part) return finish()
      const speech = new SpeechSynthesisUtterance(part.trim())
      speech.lang = lang
      if (voice) speech.voice = voice
      speech.rate = te ? 0.82 * speed : 0.93
      const retry = te ? backup : failed
      if (te) timer = window.setTimeout(backup, 4000)
      speech.onstart = () => { if (te && !fallback) clearTimeout(timer) }
      speech.onend = () => {
        if (stopCurrent !== stop || fallback) return
        clearTimeout(timer)
        parts.shift()
        next()
      }
      speech.onerror = retry
      try { synth.speak(speech) } catch { retry() }
    }
    stopCurrent = owner.stop = stop
    setPlaying(true)
    if (te && (!voice || !window.SpeechSynthesisUtterance)) backup()
    else next()
  }
  const label = playing ? (te ? 'ఆపండి' : 'Stop') : (whole ? 'పూర్తి పాఠం వినండి' : te ? 'వినండి' : 'Read aloud')
  const Icon = playing ? Square : Mic
  return <div className="tr-reader">
    <button type="button" onClick={toggle} aria-label={label + ' · ' + title} data-playing={playing}>
      <Icon size={18} aria-hidden="true" />{label}
    </button>
    {te && <details>
      <summary>వాయిస్, వేగం</summary>
      <label>వాయిస్
        <select value={preferred} disabled={playing} onChange={e => setPreferred(e.target.value)}>
          <option value="">ఆటో · {options[0]?.name ?? 'సాధారణ వాయిస్'}</option>
          {options.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
          <option value="basic">సాధారణ వాయిస్</option>
        </select>
      </label>
      <label>వేగం
        <select value={speed} disabled={playing} onChange={e => setSpeed(Number(e.target.value))}>
          <option value={0.85}>నెమ్మదిగా</option>
          <option value={1}>సాధారణం</option>
          <option value={1.2}>వేగంగా</option>
        </select>
      </label>
    </details>}
    {error && <small role="status">{error}</small>}
  </div>
}
