import './technology.css'

const examples = [
  {
    photo: 0,
    en: [
      'Automatic doors',
      'A sensor spots you as you walk up to the door. A motor slides the door open. Once you pass through and the path is clear, the door closes.',
    ],
    te: [
      'ఆటోమేటిక్ తలుపులు',
      'మీరు దగ్గరకు రాగానే సెన్సర్ గుర్తిస్తుంది. మోటారు తలుపు తెరుస్తుంది. మీరు వెళ్లాక దారిలో ఎవరూ లేకపోతే తలుపు మూసుకుంటుంది.',
    ],
  },
  {
    photo: 1,
    en: [
      'Street lights',
      'A light sensor checks how bright it is outside. The street light turns on when it gets dark and turns off when the sun comes up.',
    ],
    te: ['వీధి దీపాలు', 'బయట ఎంత వెలుతురు ఉందో సెన్సర్ కొలుస్తుంది. చీకటి పడితే వీధి దీపం వెలుగుతుంది. తెల్లవారితే ఆరిపోతుంది.'],
  },
  {
    photo: 2,
    en: [
      'Drones on farms',
      'A farmer fills a small tank on the drone with liquid plant food. As the drone flies over the field, it sprays the liquid on the crops.',
    ],
    te: [
      'పొలాల్లో డ్రోన్లు',
      'రైతు డ్రోన్‌పై ఉన్న చిన్న ట్యాంకులో ద్రవ ఎరువు నింపుతారు. డ్రోన్ పొలంపై ఎగురుతూ పంట మీద ఎరువు పిచికారీ చేస్తుంది.',
    ],
  },
  {
    photo: 3,
    en: [
      'Smart traffic lights',
      'Sensors count the cars waiting at a crossing. When one road is busy, the green light can stay on longer to let more cars pass.',
    ],
    te: [
      'ట్రాఫిక్ సిగ్నళ్లు',
      'కూడలిలో వేచి ఉన్న వాహనాలను సెన్సర్లు లెక్కిస్తాయి. ఒక రోడ్డుపై రద్దీ ఎక్కువగా ఉంటే మరిన్ని వాహనాలు వెళ్లేందుకు పచ్చ లైట్ ఎక్కువసేపు వెలుగుతుంది.',
    ],
  },
  {
    photo: 4,
    en: [
      'Smart homes',
      'You can use a phone to turn on a lamp or change its colour. The phone sends a signal to the lamp, even when you are in another room.',
    ],
    te: ['స్మార్ట్ ఇళ్లు', 'ఫోన్‌తో దీపాన్ని వెలిగించవచ్చు, దాని రంగు మార్చవచ్చు. మీరు వేరే గదిలో ఉన్నా ఫోన్ దీపానికి సంకేతం పంపుతుంది.'],
  },
  {
    photo: 5,
    en: [
      'Air conditioners',
      'You set the temperature with a remote. A sensor checks the room temperature. When the room gets too warm, the AC cools it down.',
    ],
    te: [
      'ఎయిర్ కండిషనర్లు',
      'రిమోట్‌తో కావాల్సిన ఉష్ణోగ్రతను ఎంచుకుంటారు. గది ఉష్ణోగ్రతను సెన్సర్ కొలుస్తుంది. వేడి పెరిగితే ఏసీ గదిని చల్లబరుస్తుంది.',
    ],
  },
  {
    photo: 6,
    en: [
      'TV remotes',
      'Press the volume button on a TV remote. It sends a signal to the TV. The TV reads the signal and makes the sound louder or softer.',
    ],
    te: ['టీవీ రిమోట్లు', 'రిమోట్‌లో వాల్యూమ్ బటన్ నొక్కితే టీవీకి సంకేతం వెళ్తుంది. ఆ సంకేతాన్ని బట్టి టీవీ శబ్దం పెరుగుతుంది లేదా తగ్గుతుంది.'],
  },
  {
    photo: null,
    en: [
      'Water tanks',
      'A sensor checks how much water is in the tank. When the water level is low, the pump starts. When the tank is full, the pump stops.',
    ],
    te: ['నీటి ట్యాంకులు', 'ట్యాంకులో నీటి మట్టాన్ని సెన్సర్ కొలుస్తుంది. నీరు తగ్గితే పంపు మొదలవుతుంది. ట్యాంకు నిండగానే పంపు ఆగిపోతుంది.'],
  },
  {
    photo: 7,
    en: [
      'Power substations',
      'Electricity travels long distances at high voltage. A transformer at a substation lowers the voltage before the power goes to nearby streets.',
    ],
    te: [
      'విద్యుత్ సబ్‌స్టేషన్లు',
      'విద్యుత్ అధిక వోల్టేజీతో దూర ప్రాంతాలకు చేరుతుంది. దగ్గరలోని వీధులకు పంపే ముందు సబ్‌స్టేషన్‌లోని ట్రాన్స్‌ఫార్మర్ వోల్టేజీని తగ్గిస్తుంది.',
    ],
  },
  {
    photo: 8,
    en: [
      'Robots that find their way',
      'A robot uses sensors to spot things in its path. If a box blocks the way, the robot can stop, turn and drive around it.',
    ],
    te: [
      'దారి కనుగొనే రోబోట్లు',
      'రోబోట్ దారిలో ఉన్న వస్తువులను సెన్సర్లతో గుర్తిస్తుంది. ఒక పెట్టె అడ్డుగా ఉంటే రోబోట్ ఆగి, పక్కకు తిరిగి, దాని చుట్టూ వెళ్తుంది.',
    ],
  },
]

function WaterTank({ title }: { title: string }) {
  return (
    <svg role="img" aria-label={title} viewBox="0 0 640 300">
      <rect width="640" height="300" fill="#e5f4ff" />
      <path d="M0 220 Q190 175 410 215 T640 187 V300H0Z" fill="#b7e0db" />
      <ellipse cx="324" cy="262" rx="240" ry="15" fill="#89c5c2" />
      <path d="M135 231V51H330V104" fill="none" stroke="#446182" strokeWidth="16" strokeLinejoin="round" />
      <rect x="231" y="78" width="262" height="181" rx="27" stroke="#224c76" strokeWidth="8" fill="#fff" />
      <path
        d="M237 143Q265 131 300 143T370 143T440 143T487 143V230Q487 253 464 253H260Q237 253 237 230Z"
        fill="#2499dd"
      />
      <path d="M268 114h34m-34 27h20m-20 27h34m-34 27h20m-20 27h34" stroke="#143b63" strokeWidth="5" />
      <path d="M439 63v77" stroke="#163f64" strokeWidth="7" />
      <rect x="419" y="131" width="40" height="20" rx="8" fill="#ffb34b" />
      <rect x="408" y="48" width="62" height="34" rx="8" fill="#193966" />
      <circle cx="451" cy="65" r="6" fill="#69fbd1" />
      <path d="M409 65V22H85V230H115" fill="none" stroke="#193966" strokeWidth="4" />
      <rect x="100" y="248" width="106" height="13" rx="5" fill="#193966" />
      <rect x="130" y="205" width="72" height="45" rx="9" fill="#1a60a9" />
      <circle cx="133" cy="224" r="31" fill="#287bd2" stroke="#163f64" strokeWidth="7" />
      <circle cx="133" cy="224" r="11" fill="#dbeafe" />
    </svg>
  )
}

export function ConceptDemos({ language }: { language: 'en' | 'te' }) {
  return (
    <section
      className="tr-examples"
      aria-label={language === 'te' ? 'సాంకేతిక ఉదాహరణలు' : 'Everyday technology examples'}
    >
      {examples.map(({ photo, ...copy }) => {
        const [title, text] = copy[language]
        return (
          <article key={copy.en[0]}>
            {photo === null ? (
              <WaterTank title={title} />
            ) : (
              <img src={`/simulations/${photo}.webp`} alt="" loading={photo < 2 ? 'eager' : 'lazy'} />
            )}
            <div>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
          </article>
        )
      })}
    </section>
  )
}
