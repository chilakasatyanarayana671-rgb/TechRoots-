import type { Experiment } from './experiments'

export type Controls = { a: boolean; b: boolean; reading: number }
export type Frame = { outputs: Record<number, number>; ms: number }
export function setup(e: Experiment) {
  const pins = e.pins.map((p) => '  pinMode(' + p + ', OUTPUT);')
  if (e.input === 'button' || e.input === 'pair') pins.push('  pinMode(2, INPUT_PULLUP);')
  if (e.input === 'pair') pins.push('  pinMode(3, INPUT_PULLUP);')
  return ['void setup() {', ...pins, '}'].join('\n')
}
export const body = (e: Experiment) => e.pieces.map((p) => p[2]).join('\n')
export const sketch = (e: Experiment, code: string) =>
  setup(e) +
  '\n\nvoid loop() {\n' +
  code
    .split('\n')
    .map((s) => '  ' + s)
    .join('\n') +
  '\n}\n'

// Read just the classroom sketch language. Never execute text as JavaScript.
export function runLoop(e: Experiment, code: string, input: Controls, te = false): Frame[] {
  const frames: Frame[] = []
  const outputs: Record<number, number> = {}
  const vars = new Map<string, number>()
  let block: 'plain' | 'yes' | 'no' = 'plain',
    condition = false
  let line = 0,
    pending = false
  const fail = (en: string, tel: string): never => {
    throw new Error((te ? 'లైన్ ' : 'Line ') + line + ' — ' + (te ? tel : en))
  }
  function sensor() {
    if (!e.input || e.input === 'button' || e.input === 'pair')
      fail('There is no A0 sensor here.', 'ఇక్కడ A0 సెన్సర్ లేదు.')
    return input.reading
  }
  function test(s: string) {
    const button = s.match(/^digitalRead\(([23])\)==(LOW|HIGH)$/)
    if (button) {
      if (e.input !== 'pair' && !(e.input === 'button' && button[1] === '2'))
        fail('Check the button pin.', 'బటన్ పిన్ చూడండి.')
      return (button[1] === '2' ? input.a : input.b) === (button[2] === 'LOW')
    }
    const analog = s.match(/^analogRead\(A0\)(<|>)(\d{1,4})$/)
    if (analog && Number(analog[2]) <= 1023)
      return analog[1] === '<' ? sensor() < +analog[2] : sensor() > +analog[2]
    return fail('Check the sensor test.', 'సెన్సర్ షరతు చూడండి.')
  }
  function number(s: string) {
    if (/^\d{1,5}$/.test(s)) return +s
    if (vars.has(s)) return vars.get(s)!
    return fail('Use a whole number or a value you defined above.', 'పూర్ణ సంఖ్య లేదా పైన ఉన్న విలువ వాడండి.')
  }
  for (const raw of code.split('\n')) {
    line++
    const s = raw.split('//')[0].replace(/\s/g, '')
    if (!s) continue
    if (line > 100 || s.length > 180) fail('Use a shorter program.', 'చిన్న ప్రోగ్రామ్ వాడండి.')
    const check = s.match(/^if\((.+)\)\{$/)
    if (check && block === 'plain') {
      const terms = check[1].split(/(&&|\|\|)/)
      if (terms.length > 3) fail('Use at most two tests.', 'రెండు షరతులు మాత్రమే వాడండి.')
      const first = test(terms[0]),
        second = terms.length > 1 ? test(terms[2]) : false
      condition = terms[1] === '&&' ? first && second : first || second
      block = 'yes'
      continue
    }
    if (s === '}else{' && block === 'yes') {
      block = 'no'
      continue
    }
    if (s === '}' && block !== 'plain') {
      block = 'plain'
      continue
    }
    const active = block === 'plain' || (block === 'yes' ? condition : !condition)
    const variable = s.match(/^int([a-zA-Z]\w*)=(analogRead\(A0\)|\w+)(?:\/(\d+))?;$/)
    if (variable && block === 'plain') {
      const divisor = Number(variable[3] ?? 1)
      if (!divisor || vars.has(variable[1])) fail('Check the name and divisor.', 'పేరు, భాగహారం సరిచూడండి.')
      vars.set(
        variable[1],
        Math.floor((variable[2] === 'analogRead(A0)' ? sensor() : number(variable[2])) / divisor),
      )
      continue
    }
    const delay = s.match(/^delay\((\d+)\);$/)
    if (delay) {
      const ms = Number(delay[1])
      if (ms < 50 || ms > 10000) fail('Choose a wait from 50 to 10000 ms.', '50 నుంచి 10000 ms వరకు వాడండి.')
      if (active) {
        frames.push({ outputs: { ...outputs }, ms })
        pending = false
      }
      continue
    }
    const cmd = s.match(/^(digitalWrite|analogWrite|tone|noTone)\((\d+)(?:,(\w+))?\);$/)
    if (!cmd)
      return fail('Check this command, its brackets and the semicolon.', 'కమాండ్, బ్రాకెట్లు, సెమికోలన్ సరిచూడండి.')
    const [, op, p, arg] = cmd,
      pin = Number(p)
    if (!e.pins.includes(pin) || Boolean(e.sound) !== ['tone', 'noTone'].includes(op))
      fail('Use an output pin shown in the picture.', 'చిత్రంలో ఉన్న అవుట్‌పుట్ పిన్ వాడండి.')
    let value = 0
    if (op === 'digitalWrite') {
      if (arg !== 'HIGH' && arg !== 'LOW') fail('Use HIGH or LOW.', 'HIGH లేదా LOW వాడండి.')
      value = arg === 'HIGH' ? 255 : 0
    } else if (op === 'noTone') {
      if (arg) fail('Use noTone(8);', 'noTone(8); వాడండి.')
    } else {
      value = number(arg || '')
      if (op === 'tone' && (value < 100 || value > 1500))
        fail('Choose 100 to 1500 Hz.', '100 నుంచి 1500 Hz వాడండి.')
      if (op === 'analogWrite' && value > 255) fail('Choose 0 to 255.', '0 నుంచి 255 వాడండి.')
    }
    if (active) {
      outputs[pin] = value
      pending = true
    }
  }
  if (block !== 'plain' || !frames.length || pending)
    fail('Close any open braces and end with a delay.', 'బ్రాకెట్లు మూసి చివర delay వాడండి.')
  return frames
}
