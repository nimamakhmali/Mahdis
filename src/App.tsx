import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import { Background, fa, type Mode } from './components'
import { Dock, SoundButton } from './gecko'
import { Prologue } from './prologue'
import { Cake, Finale, Globe, Leaves, Penalty, Fire, type SceneProps } from './scenes'
import { audio } from './audio'
import { CONFIG } from './config'
import { startBirthdayVideoDownload } from './video-preloader'

const scenes = [Leaves, Globe, Fire, Penalty, Cake, Finale]
const battery = [22, 40, 58, 76, 92, 100]

// پرش به صحنه فقط در حالت توسعه کار می‌کند؛ در نسخه‌ی نهایی غیرفعال است
const q = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('s') : null
const qs = q === null ? null : Math.min(Math.max(parseInt(q, 10) || 0, 0), scenes.length - 1)

export default function App() {
  const [phase, setPhase] = useState<'intro' | 'story'>(qs === null ? 'intro' : 'story')
  const [run, setRun] = useState(0)
  const [step, setStep] = useState(qs ?? 0)
  const [mode, setMode] = useState<Mode>(qs && qs > 0 ? 'snow' : 'autumn')
  const [line, setLine] = useState('')
  const [pro, setPro] = useState(3)
  const [sound, setSound] = useState(true)

  useEffect(() => { audio.setEnabled(sound) }, [sound])
  useEffect(() => {
  void startBirthdayVideoDownload().catch(() => {})
  }, [])
  useEffect(() => {
    new Image().src = CONFIG.geckoStory
  }, [])
  const say = useCallback((s: string) => setLine(s), [])
  const next = useCallback(() => setStep(s => Math.min(s + 1, scenes.length - 1)), [])
  const startStory = useCallback(() => setPhase('story'), [])
  const restart = useCallback(() => {
    setStep(0); setMode('autumn'); setLine(''); setPro(3)
    setRun(r => r + 1); setPhase('intro')
  }, [])

  const props: SceneProps = { next, restart, say, setMode }
  const Scene = scenes[step]
  const b = phase === 'intro' ? pro : battery[step]

  return (
    <>



      <Background mode={mode} />
      <div className="app">
        <header className="topbar">
          <div className="battery">
            <span>🔋 باتری اجتماعی</span>
            <div className="bar"><i style={{ width: `${b}%` }} /></div>
            <b>{fa(b)}٪</b>
          </div>
          <SoundButton on={sound} toggle={() => setSound(v => !v)} />
        </header>

        {phase === 'story' && (
          <div className="dots">
            {scenes.map((_, i) => <i key={i} className={i === step ? 'on' : i < step ? 'past' : ''} />)}
          </div>
        )}

        {phase === 'intro' ? (
          <Prologue key={run} onDone={startStory} setBattery={setPro} />
        ) : (
          <>
            <main className="stage">
              <AnimatePresence mode="wait">
                <Scene key={step} {...props} />
              </AnimatePresence>
            </main>
            <Dock say={line} />
          </>
        )}
      </div>
    </>
  )
}