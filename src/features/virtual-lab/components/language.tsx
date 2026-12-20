import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

export type LabLanguage = 'en' | 'te'
const languageKey = 'techroots.virtual-lab.language.v1'

const telugu: Record<string,string> = {
  'A free interactive learning space':'ఉచిత ఇంటరాక్టివ్ అభ్యాస వేదిక',
  'Imagine it. Build it. Learn it.':'ఊహించండి. నిర్మించండి. నేర్చుకోండి.',
  'Explore electronics, sensors, logic and robotics in your browser. No registration or physical components required.':'ఎలక్ట్రానిక్స్, సెన్సర్లు, లాజిక్ మరియు రోబోటిక్స్‌ను బ్రౌజర్‌లో నేర్చుకోండి. నమోదు లేదా భౌతిక భాగాలు అవసరం లేదు.',
  'Electronics experiments':'ఎలక్ట్రానిక్స్ ప్రయోగాలు',
  'Change component values and observe calculations based on documented idealized DC circuit models.':'భాగాల విలువలను మార్చి, ఆదర్శ DC సర్క్యూట్ నమూనాల లెక్కలను గమనించండి.',
  'Digital electronics':'డిజిటల్ ఎలక్ట్రానిక్స్',
  'Toggle binary inputs and explore live logic outputs, Boolean expressions and generated truth tables.':'బైనరీ ఇన్‌పుట్‌లను మార్చి, లాజిక్ అవుట్‌పుట్‌లు మరియు ట్రూత్ టేబుల్‌ను పరిశీలించండి.',
  'Build a simple LED circuit':'సరళమైన LED సర్క్యూట్ నిర్మించండి',
  'Arrange supported parts in one ideal single-series DC loop. Use the component buttons as an accessible alternative to drag and drop.':'మద్దతు ఉన్న భాగాలతో ఒక సిరీస్ DC లూప్‌ను అమర్చండి. డ్రాగ్ చేయలేకపోతే భాగాల బటన్లను ఉపయోగించండి.',
  'Explore sensors':'సెన్సర్లను పరిశీలించండి',
  'Change an environmental input and observe an educational model. These values are simulated, not measurements from a real sensor.':'పరిసర ఇన్‌పుట్‌ను మార్చి విద్యా నమూనాను గమనించండి. ఇవి నిజమైన సెన్సర్ కొలతలు కావు; అనుకరణ విలువలు.',
  'Automation laboratory':'ఆటోమేషన్ ప్రయోగశాల',
  'Change a simulated sensor input and follow a simple threshold controller to its actuator decision.':'అనుకరణ సెన్సర్ ఇన్‌పుట్‌ను మార్చి, కంట్రోలర్ నిర్ణయం మరియు యాక్చుయేటర్ చర్యను గమనించండి.',
  'Drive a differential robot':'రోబోట్‌ను నడిపించండి',
  'Use on-screen controls or arrow keys to navigate a simple arena. Collision and distance values are calculated from the robot position.':'స్క్రీన్ నియంత్రణలు లేదా బాణం కీలతో రోబోట్‌ను నడపండి. ఢీకొనడం మరియు దూరం స్థానాన్ని ఆధారంగా లెక్కించబడతాయి.',
  'Arduino-style pin simulation':'Arduino తరహా పిన్ అనుకరణ',
  'Run a built-in blink template or read a simulated button. This is a fixed educational model, not an Arduino emulator.':'అంతర్నిర్మిత LED బ్లింక్ నమూనాను లేదా బటన్ ఇన్‌పుట్‌ను ప్రయత్నించండి. ఇది స్థిర విద్యా నమూనా; Arduino ఎమ్యులేటర్ కాదు.',
  'Try a challenge':'ఒక సవాలును ప్రయత్నించండి',
  'Solve a short task using the supported simulations. Only anonymous progress on this device is saved.':'మద్దతు ఉన్న అనుకరణలతో చిన్న సవాలును పరిష్కరించండి. ఈ పరికరంలో పేరు లేని పురోగతి మాత్రమే నిల్వ అవుతుంది.',
  'Electronics · Ohm’s law, LED circuits, resistors and voltage dividers.':'ఓమ్ నియమం, LED సర్క్యూట్లు, రెసిస్టర్లు మరియు వోల్టేజ్ డివైడర్లు.',
}

interface LanguageContextValue {
  language: LabLanguage
  toggle: () => void
  translate: (text: string) => string
}
const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LabLanguageProvider({ children }: { children: ReactNode }) {
  const [language,setLanguage]=useState<LabLanguage>(()=>{try{return localStorage.getItem(languageKey)==='te'?'te':'en'}catch{return 'en'}})
  const value=useMemo<LanguageContextValue>(()=>({
    language,
    toggle:()=>{
      const next:LabLanguage=language==='en'?'te':'en'
      setLanguage(next)
      try{localStorage.setItem(languageKey,next)}catch{/* Language choice remains available for this page session. */}
    },
    translate:(text)=>language==='te'?(telugu[text]??text):text,
  }),[language])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLabLanguage() {
  const value=useContext(LanguageContext)
  if(!value)throw new Error('useLabLanguage must be used inside LabLanguageProvider.')
  return value
}

export function LabLanguageToggle() {
  const {language,toggle}=useLabLanguage()
  return <button className="lab-language-toggle" onClick={toggle} aria-label="Toggle Telugu and English">{language==='en'?'తెలుగు':'English'}</button>
}
