// Each puzzle piece has a child-friendly label and the Arduino statements it represents.
export type Piece = [string, string, string]
type Input = 'button' | 'pair' | 'dial' | 'light' | 'water'
export type Experiment = {
  name: [string, string]
  aim: [string, string]
  tryIt: [string, string]
  pins: number[]
  pieces: Piece[]
  input?: Input
  rgb?: boolean
  sound?: boolean
}
const wait = (ms: number): Piece => [`Wait ${ms} ms`, `${ms} ms ఆగండి`, `delay(${ms});`]
const set = (pin: number, on: boolean) => `digitalWrite(${pin}, ${on ? 'HIGH' : 'LOW'});`
const lamp = (on: boolean): Piece => [
  on ? 'Turn the LED on' : 'Turn the LED off',
  on ? 'LED వెలిగించండి' : 'LED ఆర్పండి',
  set(9, on),
]
const phase = (en: string, te: string, pins: number[], on: number, ms: number): Piece => [
  en,
  te,
  [...pins.map((p) => set(p, p === on)), wait(ms)[2]].join('\n'),
]
const level = (n: number): Piece => [`Set brightness to ${n}`, `వెలుతురు ${n}కి మార్చండి`, `analogWrite(9, ${n});`]
const note = (hz: number, ms: number): Piece => [
  `Play ${hz} Hz for ${ms} ms`,
  `${hz} Hz స్వరం ${ms} ms వినండి`,
  `tone(8, ${hz});\ndelay(${ms});`,
]
const quiet: Piece = ['Stop the sound', 'శబ్దం ఆపండి', 'noTone(8);']
const check = (en: string, te: string, condition: string): Piece[] => [
  [en, te, `if (${condition}) {`],
  ['Yes: light the LED', 'అవును: LED వెలిగించండి', '  ' + set(9, true)],
  ['Otherwise, turn it off', 'లేకపోతే LED ఆర్పండి', `} else {\n  ${set(9, false)}\n}`],
  wait(100),
]
const three = [9, 10, 11]
const mix = (en: string, te: string, r: number, g: number, b: number): Piece => [
  en,
  te,
  [r, g, b].map((v, i) => `analogWrite(${9 + i}, ${v});`).join('\n') + '\ndelay(1200);',
]
export const lessons: Experiment[] = [
  {
    name: ['Blink an LED', 'LED వెలిగించి ఆర్పడం'],
    aim: ['Make one light blink once every second.', 'ప్రతి సెకనుకు ఒకసారి LED వెలిగించి ఆర్పండి.'],
    tryIt: [
      'Change both waits from 500 to 1000 in Code. Does the light blink faster or slower?',
      'కోడ్‌లో రెండు 500 విలువలను 1000కి మార్చండి. దీపం వేగంగా మెరుస్తుందా, నెమ్మదిగానా?',
    ],
    pins: [9],
    pieces: [lamp(true), wait(500), lamp(false), wait(500)],
  },
  {
    name: ['Traffic light', 'ట్రాఫిక్ లైట్'],
    aim: [
      'Make a traffic light go from red to green to yellow.',
      'ఎరుపు, ఆకుపచ్చ, పసుపు దీపాలను వరుసగా వెలిగించండి.',
    ],
    tryIt: [
      'Count how long each light stays on. Which colour lasts the shortest time?',
      'ప్రతి రంగు ఎంతసేపు వెలుగుతుందో లెక్కించండి. ఏ రంగు తక్కువసేపు ఉంటుంది?',
    ],
    pins: three,
    pieces: [
      phase('Red • stop for 3 seconds', 'ఎరుపు • 3 సెకన్లు ఆగండి', three, 9, 3000),
      phase('Green • go for 3 seconds', 'ఆకుపచ్చ • 3 సెకన్లు వెళ్లండి', three, 11, 3000),
      phase('Yellow • wait 1 second', 'పసుపు • 1 సెకను ఆగండి', three, 10, 1000),
    ],
  },
  {
    name: ['Two lights take turns', 'మారిపోతున్న రెండు దీపాలు'],
    aim: [
      'Keep one light on while the other is off. Start with red.',
      'మొదట ఎరుపు వెలిగించండి. ఒక దీపం వెలిగితే మరొకటి ఆరాలి.',
    ],
    tryIt: [
      'Change one wait to 2000. Which light stays on longer?',
      'ఒక విరామాన్ని 2000కి మార్చండి. ఏ దీపం ఎక్కువసేపు వెలుగుతుంది?',
    ],
    pins: [9, 10],
    pieces: [
      phase('Red on, yellow off', 'ఎరుపు వెలిగించి పసుపు ఆర్పండి', [9, 10], 9, 800),
      phase('Yellow on, red off', 'పసుపు వెలిగించి ఎరుపు ఆర్పండి', [9, 10], 10, 800),
    ],
  },
  {
    name: ['Chasing lights', 'వరుస దీపాలు'],
    aim: [
      'Move a spot of light from left to right, then back to the middle.',
      'వెలుగును ఎడమ నుంచి కుడికి, తిరిగి మధ్యకు కదిలించండి.',
    ],
    tryIt: [
      'Watch the middle LED. How many times does it light up in one round?',
      'ఒక చుట్టులో మధ్య దీపం ఎన్నిసార్లు వెలుగుతుంది?',
    ],
    pins: three,
    pieces: [
      phase('Left', 'ఎడమ', three, 9, 500),
      phase('Middle', 'మధ్య', three, 10, 500),
      phase('Right', 'కుడి', three, 11, 500),
      phase('Middle', 'మధ్య', three, 10, 500),
    ],
  },
  {
    name: ['A heartbeat light', 'గుండె చప్పుడు లాంటి దీపం'],
    aim: ['Make two quick flashes followed by a long rest.', 'రెండు చిన్న మెరుపుల తర్వాత ఎక్కువసేపు ఆగండి.'],
    tryIt: [
      'Tap your desk in time with the light. Make the last rest shorter.',
      'దీపంతో పాటు బల్లపై తట్టండి. చివరి విరామం తగ్గించండి.',
    ],
    pins: [9],
    pieces: [lamp(true), wait(200), lamp(false), wait(200), lamp(true), wait(200), lamp(false), wait(1400)],
  },
  {
    name: ['Dim and bright', 'వెలుతురు మార్చడం'],
    aim: [
      'Start dim, get brighter in three steps, then turn the light off.',
      'తక్కువ వెలుతురుతో మొదలుపెట్టి మూడు దశల్లో పెంచి దీపం ఆర్పండి.',
    ],
    tryIt: [
      'Try 10 instead of 40. Zero means off and 255 is full brightness.',
      '40 బదులు 10 ప్రయత్నించండి. 0 అంటే ఆఫ్, 255 అంటే పూర్తి వెలుతురు.',
    ],
    pins: [9],
    pieces: [level(40), wait(900), level(125), wait(900), level(255), wait(900), level(0), wait(900)],
  },
  {
    name: ['Mix colours', 'రంగులు కలపడం'],
    aim: [
      'Mix red and green, then green and blue, then red and blue in one light.',
      'ఎరుపు, ఆకుపచ్చ తర్వాత ఆకుపచ్చ, నీలం తర్వాత ఎరుపు, నీలం కలపండి.',
    ],
    tryIt: [
      'Set all three numbers to 255 in the first group. What colour do you see?',
      'మొదటి మూడు విలువలు 255గా మార్చండి. ఏ రంగు కనిపిస్తుంది?',
    ],
    pins: three,
    rgb: true,
    pieces: [
      mix('Red + green', 'ఎరుపు + ఆకుపచ్చ', 255, 255, 0),
      mix('Green + blue', 'ఆకుపచ్చ + నీలం', 0, 255, 255),
      mix('Red + blue', 'ఎరుపు + నీలం', 255, 0, 255),
    ],
  },
  {
    name: ['Push to light up', 'బటన్‌తో దీపం'],
    aim: ['Light the LED only when the button is pressed.', 'బటన్ నొక్కినప్పుడు మాత్రమే దీపం వెలిగించండి.'],
    tryIt: ['Tap the button once to press it. Tap again to let go.', 'బటన్ ఒకసారి తాకి నొక్కండి. మళ్లీ తాకి వదలండి.'],
    pins: [9],
    input: 'button',
    pieces: check('Is A pressed?', 'A నొక్కారా?', 'digitalRead(2) == LOW'),
  },
  {
    name: ['Fridge light', 'ఫ్రిజ్ దీపం'],
    aim: [
      'Make a light that goes out when a closed fridge door pushes a button.',
      'ఫ్రిజ్ తలుపు మూసి బటన్ నొక్కినప్పుడు దీపం ఆరాలి.',
    ],
    tryIt: ['Press A to close the door. Let go to open it.', 'తలుపు మూయడానికి A నొక్కండి. తెరవడానికి వదలండి.'],
    pins: [9],
    input: 'button',
    pieces: check('Is A released?', 'A వదిలారా?', 'digitalRead(2) == HIGH'),
  },
  {
    name: ['Two-button lock', 'రెండు బటన్ల తాళం'],
    aim: ['Turn on the light only when both buttons are pressed.', 'రెండు బటన్లు నొక్కితేనే దీపం వెలగాలి.'],
    tryIt: ['Press A, then B. Now let go of A. What happens?', 'A తర్వాత B నొక్కండి. ఇప్పుడు A వదిలితే ఏమవుతుంది?'],
    pins: [9],
    input: 'pair',
    pieces: check(
      'Are A AND B pressed?',
      'A, B రెండూ నొక్కారా?',
      'digitalRead(2) == LOW && digitalRead(3) == LOW',
    ),
  },
  {
    name: ['Two doorbells, one light', 'రెండు బెల్లు, ఒక దీపం'],
    aim: ['Let either button turn on the same light.', 'ఏ బటన్ నొక్కినా ఒకే దీపం వెలగాలి.'],
    tryIt: [
      'Try A alone, B alone and both together. Compare this with the lock.',
      'A, B విడిగా, తర్వాత కలిపి నొక్కండి. తాళంతో పోల్చండి.',
    ],
    pins: [9],
    input: 'pair',
    pieces: check('Is A OR B pressed?', 'A లేదా B నొక్కారా?', 'digitalRead(2) == LOW || digitalRead(3) == LOW'),
  },
  {
    name: ['Turn a brightness knob', 'నాబ్‌తో వెలుతురు'],
    aim: ['Use a knob to make the light dimmer or brighter.', 'నాబ్ తిప్పి వెలుతురు తగ్గించండి లేదా పెంచండి.'],
    tryIt: [
      'Slide from 0 to 1023. Dividing by 4 gives the LED a number from 0 to 255.',
      '0 నుంచి 1023 వరకు జరపండి. 4తో భాగిస్తే LEDకి 0 నుంచి 255 వరకు విలువ వస్తుంది.',
    ],
    pins: [9],
    input: 'dial',
    pieces: [
      ['Read the knob', 'నాబ్ విలువ చదవండి', 'int value = analogRead(A0);'],
      ['Divide by 4', '4తో భాగించండి', 'int brightness = value / 4;'],
      ['Set LED brightness', 'LED వెలుతురు మార్చండి', 'analogWrite(9, brightness);'],
      wait(100),
    ],
  },
  {
    name: ['Automatic night light', 'రాత్రి దీపం'],
    aim: ['Turn on a lamp when the room gets dark.', 'చీకటి పడితే దీపం వెలగాలి.'],
    tryIt: [
      'Move the light reading below 400, then above 400. Try a new limit.',
      'వెలుతురు విలువను 400 కంటే తగ్గించి తర్వాత పెంచండి. పరిమితి మార్చండి.',
    ],
    pins: [9],
    input: 'light',
    pieces: check('Is the light reading below 400?', 'వెలుతురు 400 కన్నా తక్కువా?', 'analogRead(A0) < 400'),
  },
  {
    name: ['Low water warning', 'నీటి హెచ్చరిక'],
    aim: ['Show a red light when the water in a tank is low.', 'ట్యాంకులో నీరు తగ్గితే ఎరుపు దీపం వెలగాలి.'],
    tryIt: [
      'Lower the pretend water level to 200. Raise it to 600. Watch the light.',
      'నీటి విలువను 200కి తగ్గించి 600కి పెంచండి. దీపం గమనించండి.',
    ],
    pins: [9],
    input: 'water',
    pieces: check('Is the water reading below 300?', 'నీటి విలువ 300 కన్నా తక్కువా?', 'analogRead(A0) < 300'),
  },
  {
    name: ['Play a tiny tune', 'చిన్న పాట'],
    aim: ['Play three notes from low to high, then pause.', 'తక్కువ నుంచి ఎక్కువకు మూడు స్వరాలు పలికించి ఆపండి.'],
    tryIt: [
      'Turn on sound and listen. Change 440 to 880. Does the first note sound higher?',
      'శబ్దం ఆన్ చేసి వినండి. 440ని 880గా మార్చండి. మొదటి స్వరం పెరిగిందా?',
    ],
    pins: [8],
    sound: true,
    pieces: [note(440, 450), note(554, 450), note(659, 600), quiet, wait(1000)],
  },
]
