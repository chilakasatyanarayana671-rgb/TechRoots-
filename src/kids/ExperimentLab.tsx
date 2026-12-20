import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CircuitBoard,
  Code2,
  Copy,
  Cpu,
  GripVertical,
  Lightbulb,
  Play,
  Puzzle,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { lessons, type Experiment } from './experiments'
import { body, runLoop, setup, sketch, type Frame } from './runner'
import './lab.css'

type Words = (a: string, b: string) => string
const num = (i: number) => String(i + 1).padStart(2, '0')
const colors = ['#ff484d', '#ffca42', '#4de393']
function Picture({ e, outputs, t }: { e: Experiment; outputs: Frame['outputs']; t: Words }) {
  const rgb = e.pins.map((p) => outputs[p] || 0)
  const lamps = e.rgb || e.sound ? [0] : e.pins
  return (
    <svg
      viewBox="0 0 440 225"
      className="kl-board"
      role="img"
      aria-label={t('Arduino output', 'ఆర్డుయినో ఫలితం')}
    >
      <defs>
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1" fill="#335176" />
        </pattern>
        <radialGradient id="glow">
          <stop stopColor="#fff" stopOpacity=".7" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="440" height="225" fill="url(#dots)" />
      <g transform="translate(20,51)">
        <rect x="9" width="143" height="124" rx="11" fill="#087f95" stroke="#55cdd1" strokeWidth="2" />
        <rect y="23" width="40" height="34" rx="4" fill="#b5cce0" />
        <rect x="5" y="27" width="28" height="25" rx="2" fill="#829bb0" />
        <rect x="3" y="83" width="39" height="24" rx="4" fill="#142435" />
        {[9, 106].map((y) => (
          <g key={y}>
            <rect x="48" y={y} width="90" height="10" rx="2" fill="#0b2537" />
            {Array.from({ length: 11 }, (_, i) => (
              <rect key={i} x={52 + i * 7.6} y={y + 3} width="4" height="4" fill="#b5d9d9" />
            ))}
          </g>
        ))}
        <text x="58" y="49" fontWeight="800" fontSize="19" fill="white">
          UNO
        </text>
        <circle cx="124" cy="43" r="4" fill="#acf967" />
        <rect x="53" y="69" width="81" height="21" rx="2" fill="#192936" />
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} d={`M${58 + i * 7.8} 65v5m0 19v5`} stroke="#b1cdce" strokeWidth="3" />
        ))}
      </g>
      {e.pins.map((p, i) => (
        <g key={p}>
          <path
            d={`M${150 - i * 15} 65 V${34 - i * 9} H${319 + i * 12} V47`}
            stroke={e.rgb ? ['#ff6969', '#5fe4ac', '#52aaff'][i] : colors[i]}
            fill="none"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx={150 - i * 15} cy={65} r="4" fill="#fff" />
        </g>
      ))}
      <path d="M149 162V199H342V176" fill="none" stroke="#b8cbe3" strokeWidth="3" />
      <text x="192" y="188" fill="#c6dbf3" fontSize="13">
        GND
      </text>
      <rect x="263" y="44" width="157" height="137" rx="18" fill="#1b304e" stroke="#54739a" />
      {e.sound ? (
        <g>
          <circle cx="341" cy="106" r="43" fill="#09152a" stroke="#5f7792" strokeWidth="4" />
          <circle cx="341" cy="106" r="12" fill={outputs[8] ? '#74f6ce' : '#384d6c'} />
          <text x="341" y="168" fill="white" textAnchor="middle">
            D8
          </text>
        </g>
      ) : (
        lamps.map((p, i) => {
          const x = 341 + (i - (lamps.length - 1) / 2) * 48
          const strength = e.rgb ? Math.max(...rgb) / 255 : (outputs[p] || 0) / 255
          const color = e.rgb ? 'rgb(' + rgb.join(',') + ')' : colors[i]
          return (
            <g key={p} transform={`translate(${x} 104)`}>
              <path d="M-7 10v30M7 10v30" stroke="#b8cbe3" strokeWidth="3" />
              <path d="M-16 10V-9a16 16 0 0 1 32 0v19z" fill="#0c1c32" stroke={color} strokeWidth="2" />
              <path d="M-16 10V-9a16 16 0 0 1 32 0v19z" fill={color} opacity={0.2 + strength * 0.8} />
              <circle r="36" cy="-6" fill="url(#glow)" opacity={strength * 0.75} />
              <rect x="-20" y="8" width="40" height="7" rx="3" fill={color} opacity={0.5 + strength * 0.5} />
              <path
                d="M-9 -6v-4q0 -6 6 -7"
                fill="none"
                stroke="#ffffffbd"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <text y="61" textAnchor="middle" fontWeight="700" fontSize="14" fill="white">
                {e.rgb ? 'RGB' : 'D' + p}
              </text>
            </g>
          )
        })
      )}
    </svg>
  )
}

function parts(e: Experiment, t: Words) {
  const rows = [
    [
      'Arduino Uno',
      t(
        'A small board that follows your code. A pin is a place where a wire connects.',
        'కోడ్ ప్రకారం పనిచేసే బోర్డు. వైరు కలిపే చోటును పిన్ అంటారు.',
      ),
    ],
    [
      t('Jumper wires', 'వైర్లు'),
      t(
        'Wires carry signals between the parts. GND is the common return path.',
        'వైర్లు భాగాల మధ్య సంకేతాలు పంపుతాయి. GND తిరుగు మార్గం.',
      ),
    ],
  ]
  if (e.sound)
    rows.push([
      t('Piezo buzzer', 'బజర్'),
      t(
        'It makes a sound. A bigger number in hertz (Hz) makes a higher note.',
        'శబ్దం చేస్తుంది. హెర్ట్జ్ (Hz) విలువ పెరిగితే స్వరం పెరుగుతుంది.',
      ),
    ])
  else
    rows.push(
      [
        e.rgb ? t('RGB LED', 'ఆర్‌జీబీ LED') : e.pins.length + ' LED' + (e.pins.length === 1 ? '' : 's'),
        e.rgb
          ? t('One bulb mixes red, green and blue light.', 'ఒకే దీపంలో ఎరుపు, ఆకుపచ్చ, నీలం కలుస్తాయి.')
          : t(
              'An LED is a tiny light. HIGH turns it on in this circuit. LOW turns it off.',
              'LED ఒక చిన్న దీపం. ఈ సర్క్యూట్‌లో HIGH వెలిగిస్తుంది, LOW ఆర్పుతుంది.',
            ),
      ],
      [
        e.pins.length + ' × 330 Ω ' + t('resistor', 'రెసిస్టర్'),
        t(
          'A resistor limits the current. Each LED colour gets its own resistor.',
          'విద్యుత్ ప్రవాహాన్ని తగ్గిస్తుంది. ప్రతి రంగుకు ఒక రెసిస్టర్ ఉంటుంది.',
        ),
      ],
    )
  if (e.input === 'pair' || e.input === 'button')
    rows.push([
      e.input === 'pair' ? t('Two buttons', 'రెండు బటన్లు') : t('Push button', 'బటన్'),
      t(
        'Pressing connects the pin to GND. The board reads LOW when pressed and HIGH when released.',
        'నొక్కితే పిన్ GNDకి కలుస్తుంది. నొక్కినప్పుడు LOW, వదిలితే HIGH వస్తుంది.',
      ),
    ])
  if (e.input === 'dial')
    rows.push([
      t('Knob (potentiometer)', 'నాబ్'),
      t(
        'Turn it to send a number between 0 and 1023 to the board.',
        'తిప్పితే బోర్డుకు 0 నుంచి 1023 మధ్య విలువ వస్తుంది.',
      ),
    ])
  if (e.input === 'light')
    rows.push([
      t('Light sensor', 'వెలుతురు సెన్సర్'),
      t(
        'It measures light. In this model, a smaller number means a darker room.',
        'వెలుతురు కొలుస్తుంది. చిన్న విలువ అంటే ఎక్కువ చీకటి.',
      ),
    ])
  if (e.input === 'water')
    rows.push([
      t('Water level sensor', 'నీటి సెన్సర్'),
      t(
        'It tells the board how full the tank is. The slider acts as the sensor.',
        'ట్యాంకులో నీటి స్థాయిని తెలియజేస్తుంది. స్లైడర్ సెన్సర్‌లా పనిచేస్తుంది.',
      ),
    ])
  return rows
}

export default function ExperimentLab({ language }: { language: 'en' | 'te' }) {
  const lang = language === 'te' ? 1 : 0
  const t: Words = (a, b) => (lang ? b : a)
  const [index, choose] = useState(0)
  const [mode, setMode] = useState<'blocks' | 'code'>('blocks')
  return (
    <section className="kl">
      <header>
        <div>
          <CircuitBoard />
          <h1>{t('Virtual Lab', 'వర్చువల్ ల్యాబ్')}</h1>
        </div>
        <span>{t('15 experiments', '15 ప్రయోగాలు')}</span>
      </header>
      <div className="kl-shell">
        <nav className="kl-list" aria-label={t('Experiments', 'ప్రయోగాలు')}>
          <h2>{t('Experiments', 'ప్రయోగాలు')}</h2>
          {lessons.map((l, i) => (
            <button key={i} aria-current={i === index ? 'step' : undefined} onClick={() => choose(i)}>
              <span>{num(i)}</span>
              {l.name[lang]}
            </button>
          ))}
        </nav>
        <div className="kl-picker">
          <label>
            {t('Choose an experiment', 'ప్రయోగం ఎంచుకోండి')}
            <select value={index} onChange={(ev) => choose(+ev.target.value)}>
              {lessons.map((l, i) => (
                <option key={i} value={i}>
                  {num(i)} · {l.name[lang]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Workshop key={index} {...{ index, choose, mode, setMode, lang, t }} />
      </div>
    </section>
  )
}

function Workshop({
  index,
  choose,
  mode,
  setMode,
  lang,
  t,
}: {
  index: number
  choose: (i: number) => void
  mode: 'blocks' | 'code'
  setMode: (m: 'blocks' | 'code') => void
  lang: number
  t: Words
}) {
  const e = lessons[index],
    hardware = parts(e, t)
  const ids = e.pieces.map((_, i) => i)
  const shuffled = [...ids.slice(1), 0]
  const [order, reorder] = useState(shuffled),
    [pick, select] = useState<number | null>(null)
  const [code, edit] = useState(body(e)),
    [notice, say] = useState(''),
    [error, warn] = useState('')
  const [input, change] = useState({ a: false, b: false, reading: 512 })
  const [frames, play] = useState<Frame[]>([]),
    [step, seek] = useState(0)
  const [sound, audible] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  const running = frames.length > 0
  const frame = frames[step]
  const outputs = frame?.outputs || {}
  const freq = outputs[8]
  const puzzle = mode === 'blocks'
  const arranged = order.map((n) => e.pieces[n][2]).join('\n')
  const match = arranged === body(e)
  const program = puzzle ? arranged : code
  const buttons = e.input === 'button' || e.input === 'pair'
  const drag = useRef<number | null>(null)
  function stop() {
    play([])
    seek(0)
    say('')
    warn('')
    select(null)
  }
  function run(current = input) {
    stop()
    if (puzzle && !match) {
      const i = order.findIndex((n, i) => e.pieces[n][2] !== e.pieces[i][2])
      warn(t('Try step ', 'ఈ దశను మార్చండి: ') + (i + 1) + ' — ' + e.pieces[i][lang])
      return
    }
    try {
      play(runLoop(e, program, current, !!lang))
      if (!running && window.innerWidth <= 760)
        document.querySelector('.kl-left>section')?.scrollIntoView({ block: 'start' })
      say(t('Running. Watch the output.', 'నడుస్తోంది. ఫలితాన్ని చూడండి.'))
    } catch (err) {
      warn((err as Error).message)
    }
  }
  function update(next: typeof input) {
    change(next)
    if (running) run(next)
  }
  function swap(a: number, b: number) {
    stop()
    const next = [...order]
    next[a] = order[b]
    next[b] = order[a]
    reorder(next)
  }
  function toggleAudio() {
    if (!sound) {
      audio.current ??= new AudioContext()
      void audio.current.resume()
    }
    audible(!sound)
  }
  useEffect(() => {
    if (!frame || frames.length < 2) return
    const id = setTimeout(() => seek((step + 1) % frames.length), frame.ms)
    return () => clearTimeout(id)
  }, [step, frames, frame])
  useEffect(() => {
    const ctx = audio.current
    if (!ctx || !sound || !freq) return
    const osc = ctx.createOscillator(),
      gain = ctx.createGain()
    gain.gain.value = 0.035
    osc.frequency.value = freq
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    return () => {
      osc.stop()
      osc.disconnect()
      gain.disconnect()
    }
  }, [sound, freq])
  useEffect(
    () => () => {
      void audio.current?.close()
    },
    [],
  )
  const label =
    e.input === 'light'
      ? t('Room light', 'గది వెలుతురు')
      : e.input === 'water'
        ? t('Water level', 'నీటి మట్టం')
        : t('Knob', 'నాబ్')
  const names = lang ? ['ఎరుపు', 'పసుపు', 'ఆకుపచ్చ'] : ['Red', 'Yellow', 'Green']
  const output = e.sound
    ? freq
      ? freq + ' Hz'
      : t('Quiet', 'నిశ్శబ్దం')
    : e.rgb
      ? 'RGB ' + e.pins.map((p) => outputs[p] || 0).join(' · ')
      : e.pins.length === 1
        ? outputs[9]
          ? t('On', 'ఆన్') + ' · ' + Math.round((outputs[9] / 255) * 100) + '%'
          : t('Off', 'ఆఫ్')
        : e.pins
            .map((p, i) => (outputs[p] ? names[i] : ''))
            .filter(Boolean)
            .join(' + ') || t('Off', 'ఆఫ్')
  return (
    <div className="kl-content">
      <div className="kl-title">
        <div>
          <small>
            {t('Experiment', 'ప్రయోగం')} {num(index)} / 15
          </small>
          <h2>{e.name[lang]}</h2>
        </div>
        <div>
          {[-1, 1].map((d) => (
            <button
              key={d}
              disabled={!lessons[index + d]}
              aria-label={
                d === 1 ? t('Next experiment', 'తదుపరి ప్రయోగం') : t('Previous experiment', 'ముందు ప్రయోగం')
              }
              onClick={() => choose(index + d)}
            >
              {d === 1 ? <ChevronRight /> : <ChevronLeft />}
            </button>
          ))}
        </div>
      </div>
      <p className="kl-aim">
        <b>{t('Aim', 'లక్ష్యం')}</b> {e.aim[lang]}
      </p>
      <div className="kl-work">
        <div className="kl-left">
          <section className="kl-box">
            <h3>
              <Cpu />
              {t('Circuit preview', 'సర్క్యూట్ నమూనా')}
            </h3>
            <Picture {...{ e, outputs, t }} />
            <div className="kl-output">
              <span>{t('Output', 'ఫలితం')}</span>
              <b>{running ? output : t('Ready', 'సిద్ధం')}</b>
            </div>
            {buttons && (
              <div className="kl-input">
                {(['a', 'b'] as const).slice(0, e.input === 'pair' ? 2 : 1).map((k, i) => (
                  <button
                    key={k}
                    aria-pressed={input[k]}
                    onClick={() => update({ ...input, [k]: !input[k] })}
                  >
                    {k.toUpperCase()} · D{2 + i} · {input[k] ? t('Pressed', 'నొక్కారు') : t('Released', 'వదిలారు')}
                  </button>
                ))}
              </div>
            )}
            {e.input && !buttons && (
              <label className="kl-input">
                {label} · A0 · {input.reading}
                <input
                  type="range"
                  min={0}
                  max={1023}
                  value={input.reading}
                  onChange={(ev) => update({ ...input, reading: +ev.target.value })}
                />
              </label>
            )}
            {e.sound && (
              <button className="kl-audio" onClick={toggleAudio}>
                {sound ? <Volume2 /> : <VolumeX />}
                {sound ? t('Mute', 'శబ్దం ఆపు') : t('Turn on sound', 'శబ్దం ఆన్ చేయండి')}
              </button>
            )}
            <p className="kl-note">
              {t('This is a model. The parts are already connected.', 'ఇది నమూనా. భాగాలు ముందే కలిపి ఉన్నాయి.')}
            </p>
          </section>
          <section className="kl-box kl-kit">
            <h3>{t('Hardware', 'హార్డ్‌వేర్')}</h3>
            <p>{hardware.map((item) => item[0]).join(' · ')}</p>
            <h3>{t('Software', 'సాఫ్ట్‌వేర్')}</h3>
            <p>
              {t(
                'TechRoots Virtual Lab runs in your browser. You do not need to install anything.',
                'ఈ ల్యాబ్ బ్రౌజర్‌లోనే పనిచేస్తుంది. ఏదీ ఇన్‌స్టాల్ చేయనవసరం లేదు.',
              )}
            </p>
          </section>
        </div>
        <section className="kl-box kl-editor">
          <div className="kl-modes">
            <button
              aria-pressed={puzzle}
              onClick={() => {
                stop()
                setMode('blocks')
              }}
            >
              <Puzzle />
              {t('Puzzle', 'పజిల్')}
            </button>
            <button
              aria-pressed={!puzzle}
              onClick={() => {
                stop()
                setMode('code')
              }}
            >
              <Code2 />
              {t('Code', 'కోడ్')}
            </button>
          </div>
          {puzzle ? (
            <>
              <p>
                {t(
                  'Drag the blocks into order. You can also tap two blocks to swap them.',
                  'బ్లాకులను వరుసలోకి లాగండి. రెండు బ్లాకులను తాకి వాటి స్థానాలు మార్చవచ్చు.',
                )}
              </p>
              <div className="kl-blocks">
                {order.map((id, i) => (
                  <div
                    key={id}
                    className={'kl-piece ' + (e.pieces[id][2].startsWith('delay') ? 'kl-wait' : '')}
                    draggable
                    onDragStart={(ev) => {
                      drag.current = i
                      ev.dataTransfer.setData('text/plain', String(i))
                    }}
                    onDragEnd={() => {
                      drag.current = null
                    }}
                    onDragOver={(ev) => ev.preventDefault()}
                    onDrop={(ev) => {
                      ev.preventDefault()
                      if (drag.current !== null) swap(drag.current, i)
                      drag.current = null
                    }}
                  >
                    <button
                      className="kl-grab"
                      aria-pressed={pick === i}
                      onClick={() => (pick === null ? select(i) : swap(pick, i))}
                    >
                      <GripVertical />
                      <b>{i + 1}</b>
                      {e.pieces[id][lang]}
                    </button>
                    {[-1, 1].map((d) => (
                      <button
                        className="kl-arrow"
                        key={d}
                        aria-label={(d === 1 ? t('Move down', 'కిందకు') : t('Move up', 'పైకి')) + ' ' + (i + 1)}
                        disabled={i + d < 0 || i + d >= order.length}
                        onClick={() => swap(i, i + d)}
                      >
                        {d === 1 ? <ArrowDown /> : <ArrowUp />}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
              <button
                className="kl-link"
                onClick={() => {
                  stop()
                  reorder(ids)
                  say(t('Now press Run.', 'ఇప్పుడు రన్ నొక్కండి.'))
                }}
              >
                <Lightbulb />
                {t('Show answer', 'సమాధానం చూడండి')}
              </button>
            </>
          ) : (
            <>
              <p>
                {t(
                  'Edit the loop below. It repeats until you stop it. 1,000 ms = 1 second.',
                  'క్రింది లూప్ మార్చండి. ఆపేవరకు ఇది తిరుగుతుంది. 1000 ms = 1 సెకను.',
                )}
              </p>
              <div className="kl-script">
                <pre>{setup(e) + '\n\nvoid loop() {'}</pre>
                <textarea
                  aria-label={t('Loop code', 'లూప్ కోడ్')}
                  spellCheck={false}
                  autoCapitalize="off"
                  maxLength={3000}
                  rows={Math.max(5, Math.min(13, code.split('\n').length))}
                  value={code}
                  onChange={(ev) => {
                    stop()
                    edit(ev.target.value)
                  }}
                />
                <pre>{'}'}</pre>
              </div>
              <button
                className="kl-link"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(sketch(e, code))
                    say(t('Sketch copied.', 'కోడ్ కాపీ అయింది.'))
                  } catch {
                    warn(t('Allow clipboard access to copy.', 'కాపీ చేయడానికి అనుమతి ఇవ్వండి.'))
                  }
                }}
              >
                <Copy />
                {t('Copy full sketch', 'కోడ్ కాపీ చేయండి')}
              </button>
              <small>
                {t(
                  'This practice editor understands the commands in these lessons. Use Wokwi for other Arduino code.',
                  'ఈ పాఠాల్లోని కమాండ్లు ఇక్కడ పనిచేస్తాయి. ఇతర కోడ్ కోసం Wokwi వాడండి.',
                )}
              </small>
            </>
          )}
          <div className="kl-run">
            <button onClick={() => (running ? stop() : run())}>
              {running ? <Square /> : <Play />}
              {running ? t('Stop', 'ఆపు') : t('Run', 'రన్')}
            </button>
            <button
              onClick={() => {
                stop()
                if (puzzle) reorder(shuffled)
                else edit(body(e))
                change({ a: false, b: false, reading: 512 })
              }}
            >
              <RotateCcw />
              {t('Reset', 'మళ్లీ మొదలు')}
            </button>
          </div>
          <p className={error ? 'kl-error' : 'kl-hint'} role="status">
            {error ||
              notice ||
              (puzzle
                ? t('Start with: ', 'మొదట: ') + e.pieces[0][lang]
                : t('Change a number, then press Run.', 'సంఖ్య మార్చి రన్ నొక్కండి.'))}
          </p>
        </section>
      </div>
      <section className="kl-box kl-process">
        <h3>
          <BookOpen />
          {t('How to do it', 'చేసే విధానం')}
        </h3>
        <ol>
          <li>
            {puzzle
              ? t('Put the blocks in order. Start with “', 'బ్లాకులు వరుసలో పెట్టండి. మొదట “') +
                e.pieces[0][lang] +
                '”.'
              : t(
                  'Read the lines inside loop(). The board follows them from top to bottom.',
                  'లూప్‌లో పంక్తులు చదవండి. బోర్డు పై నుంచి కిందకు వాటిని పాటిస్తుంది.',
                )}
          </li>
          <li>
            {t('Press Run. ', 'రన్ నొక్కండి. ')}
            {e.tryIt[lang]}
          </li>
          <li>
            {t(
              'Press Stop. Switch between Puzzle and Code to see how the same idea is written.',
              'ఆపు నొక్కండి. పజిల్, కోడ్ మార్చి ఒకే పని ఎలా చేస్తాయో చూడండి.',
            )}
          </li>
        </ol>
      </section>
      <section className="kl-box kl-parts">
        <h3>{t('What does each part do?', 'ప్రతి భాగం ఏం చేస్తుంది?')}</h3>
        <dl>
          {hardware.map(([name, desc]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{desc}</dd>
            </div>
          ))}
        </dl>
        <p className="kl-note">
          {t('Ask a teacher before connecting real parts.', 'నిజమైన భాగాలు కలిపే ముందు టీచర్ సహాయం తీసుకోండి.')}
        </p>
      </section>
      <footer>
        <a href="https://wokwi.com/projects/new/arduino-uno" target="_blank" rel="noreferrer">
          Wokwi ↗
        </a>
        <a href="https://docs.wokwi.com/" target="_blank" rel="noreferrer">
          {t('Wokwi guide', 'Wokwi గైడ్')} ↗
        </a>
        <a href="https://www.falstad.com/circuit/" target="_blank" rel="noreferrer">
          CircuitJS ↗
        </a>
        {index < 14 && (
          <button
            onClick={() => {
              choose(index + 1)
              document.querySelector('.kl')?.scrollIntoView()
            }}
          >
            {t('Next', 'తదుపరి')} · {lessons[index + 1].name[lang]}
            <ArrowRight />
          </button>
        )}
      </footer>
    </div>
  )
}
