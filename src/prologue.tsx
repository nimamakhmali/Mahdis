import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CONFIG } from './config'
import { Confetti, Typewriter } from './components'
import { GeckoImg, usePoke } from './gecko'
import { audio, sfx } from './audio'

const AGE = CONFIG.age
const fa = (n: number) => n.toLocaleString('fa-IR')

/* ---------- متن هر مرحله ---------- */
const Q = [
  `هیس... ${CONFIG.name}؟ 👀 تویی؟ یه لحظه از پشت گوشی اومدم بیرون...`,
  `خودتی! 😌 خب ${CONFIG.name}، یه سؤال جدی: میدونی امروز چه روزیه؟`,
  'آفرین! 🎂 حالا سؤال سخت‌تر: دقیقاً چندمین تولدته؟ عدد رو بذار روی سنت و تأیید کن.',
  `خب پس ${fa(AGE)} سالگی رسمی شد 🥹 آخرین سؤال: امشب قراره یه شب آروم و نیلی داشته باشیم، پر از سورپرایز. آماده‌ای؟`,
  `عالیه! ✨ باتری اجتماعیت شد ${fa(AGE)}٪؛ دقیقاً به اندازه‌ی سنت 😂 دنبالم بیا...`,
]
const BAT = [3, 8, 14, 18, AGE]

type SP = {
  say: (t: string) => void
  advance: (to: number, ms: number) => void
  celebrate: () => void
}

/* ---------- مرحله ۰: دکمه‌ی غلط کوچیک می‌شود ---------- */
const WHO_LINES = [
  'اشتباه؟! 🤨 من اسمت رو با ماژیک نوشتم رو دستم!',
  'داری دروغ میگی. دکمه هم از خجالت داره کوچیک میشه 🙈',
  'یکی دیگه بزنی دکمه غیب میشه‌ها... 😶',
  'دیدی؟ رفت. حالا بگو تویی دیگه 😌',
]

function StepWho({ say, advance }: SP) {
  const [wrong, setWrong] = useState(0)
  const [locked, setLocked] = useState(false)

  const yes = () => {
    if (locked) return
    setLocked(true)
    sfx.yes()
    audio.startMusic()
    say('آخیش! می‌دونستم خودتی 😌')
    advance(1, 1700)
  }
  const no = () => {
    if (locked) return
    sfx.nope()
    say(WHO_LINES[Math.min(wrong, WHO_LINES.length - 1)])
    setWrong(w => w + 1)
  }

  return (
    <div className="choices">
      <motion.button
        className="btn m"
        animate={{ scale: 1 + wrong * 0.08 }}
        whileTap={{ scale: 0.95 }}
        onClick={yes}
      >
        آره، منم 😌
      </motion.button>
      <AnimatePresence>
        {wrong < 4 && (
          <motion.button
            key="no"
            className="btn ghost m"
            animate={{ scale: 1 - wrong * 0.2, opacity: 1 - wrong * 0.12 }}
            exit={{ scale: 0, opacity: 0, rotate: 200 }}
            onClick={no}
          >
            نه، اشتباه اومدی 🙃
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------- مرحله ۱: گزینه‌های غلط می‌افتند ---------- */
const OPTS = [
  { id: 0, t: 'یه روز معمولیه 🥱', ok: false, r: 'معمولی؟! 😳 جدی؟ یه نگاه به تقویم بنداز... من صبر می‌کنم.' },
  { id: 1, t: 'روز جهانی مارمولک‌ها 🦎', ok: false, r: 'کاش! 🥹 ولی نه؛ هرچند خوشم اومد که به من فکر کردی. دوباره حدس بزن.' },
  { id: 2, t: 'روز تولدمممههه 🎂', ok: true, r: 'دقیقاً! 🎉 امروز روزِ توئه. و من دست‌خالی نیومدم...' },
]

function StepDay({ say, advance, celebrate }: SP) {
  const [gone, setGone] = useState<number[]>([])
  const [done, setDone] = useState(false)

  const pick = (o: (typeof OPTS)[number]) => {
    if (done) return
    if (!o.ok) {
      sfx.nope()
      setGone(g => [...g, o.id])
      say(gone.length === 1 ? 'فقط یه گزینه مونده... 😏 ' + o.r : o.r)
      return
    }
    setDone(true)
    sfx.yes()
    celebrate()
    say(o.r)
    advance(2, 2600)
  }

  return (
    <div className="opt-list">
      <AnimatePresence>
        {OPTS.filter(o => !gone.includes(o.id)).map(o => (
          <motion.button
            key={o.id}
            layout
            className={`opt m ${done && o.ok ? 'good' : ''}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ y: 280, rotate: o.id === 0 ? -25 : 25, opacity: 0, transition: { duration: 0.6, ease: 'easeIn' } }}
            onClick={() => pick(o)}
          >
            {o.t}
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  )
}

/* ---------- مرحله ۲: انتخاب‌گر سن ---------- */
const ageLine = (a: number) =>
  a <= 17 ? 'اینقدر کوچیک؟! 😂 ما که تو دبیرستان نیستیم، یه کم بزرگ‌تر شو.'
  : a === 18 ? '۱۸؟ اون موقع من هنوز یه گکوی بچه بودم 🥲 جلوتر بیا.'
  : a < AGE - 1 ? 'نزدیک‌تر شدی... ولی هنوز کمه 👆'
  : a === AGE - 1 ? 'اینو سال پیش بودی 😏 یه قدم دیگه.'
  : a === AGE ? `همینه! ✨ ${fa(AGE)} سال. حالا تأییدش کن.`
  : a < AGE + 8 ? 'هی هی! جلو افتادی؛ من هنوز آمادگیش رو ندارم 😅 یکم برگرد.'
  : 'وای نه! 😱 ما رو اینقدر زود بزرگ نکن!'

function StepAge({ say, advance, celebrate }: SP) {
  const [age, setAge] = useState(18)
  const [shake, setShake] = useState(0)
  const [done, setDone] = useState(false)

  const change = (d: number) => {
    if (done) return
    const a = Math.min(40, Math.max(10, age + d))
    if (a === age) return
    sfx.tick()
    setAge(a)
    say(ageLine(a))
  }
  const confirm = () => {
    if (done) return
    if (age !== AGE) {
      sfx.nope()
      setShake(k => k + 1)
      say(age < AGE ? 'این که سنت نیست 😂 یه نگاه به شناسنامه‌ت بنداز.' : 'نه نه، جلوتری! من هنوز نمی‌خوام بزرگ بشی 🙈')
      return
    }
    setDone(true)
    sfx.yes()
    celebrate()
    say('آره همینه! ✨ ببین چقدر زود بزرگ شدی 🥹')
    advance(3, 2300)
  }

  return (
    <div className="age-wrap">
      <div className="age-box">
        <button className="round" onClick={() => change(-1)} aria-label="کمتر">−</button>
        <div className="age-num">
          <AnimatePresence initial={false}>
            <motion.span
              key={age}
              initial={{ y: -34, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 34, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {fa(age)}
            </motion.span>
          </AnimatePresence>
        </div>
        <button className="round" onClick={() => change(1)} aria-label="بیشتر">+</button>
      </div>
      <motion.div key={shake} animate={shake ? { x: [0, -10, 10, -8, 8, 0] } : { x: 0 }} transition={{ duration: 0.4 }}>
        <button className={`btn ${age === AGE ? 'pulse' : ''}`} onClick={confirm}>تأییدش می‌کنم ✔</button>
      </motion.div>
    </div>
  )
}

/* ---------- مرحله ۳: دکمه‌ی «نه» فرار می‌کند ---------- */
const DODGE_LINES = [
  'ببینم... داری فرار می‌کنی؟ 😏',
  'دکمه‌ی «نه» رو ول کن، شلوغ نمیشه. قول میدم 🤞',
  'به خدا درونگراها رو اذیت نمی‌کنم! 😭',
  'دکمه‌ی «بله» داره بزرگ میشه، حس می‌کنم داره می‌خنده 😂',
  'باشه بابا... آخرین فرصت. 🥹',
]

function StepReady({ say, advance, celebrate }: SP) {
  const [pos, setPos] = useState({ x: 78, y: 82 })
  const [dodges, setDodges] = useState(0)
  const last = useRef(0)
  const locked = useRef(false)
  const giveUp = dodges >= DODGE_LINES.length

  const yes = () => {
    if (locked.current) return
    locked.current = true
    sfx.yes()
    celebrate()
    say('ایول! 🎉 می‌دونستم دلت باهامه.')
    advance(4, 1300)
  }

  const dodge = () => {
    if (giveUp || locked.current) return
    const now = Date.now()
    if (now - last.current < 400) return // لمس موبایل هم enter می‌فرسته هم down
    last.current = now
    sfx.dodge()
    const n = dodges + 1
    setDodges(n)
    say(DODGE_LINES[n - 1])
    if (n >= DODGE_LINES.length) return setPos({ x: 50, y: 88 })
    let nx = 0, ny = 0
    do {
      nx = 14 + Math.random() * 72
      ny = 14 + Math.random() * 72
    } while (Math.hypot(nx - pos.x, ny - pos.y) < 32 || (Math.abs(nx - 50) < 24 && Math.abs(ny - 38) < 22))
    setPos({ x: nx, y: ny })
  }

  return (
    <div className="dodge-zone">
      <motion.button
        className="btn m yes"
        style={{ x: '-50%', y: '-50%' }}
        animate={{ scale: Math.min(1 + dodges * 0.14, 1.75) }}
        onClick={yes}
      >
        آماده‌م! ✨
      </motion.button>
      <motion.button
        className="btn ghost m dodge"
        style={{ x: '-50%', y: '-50%' }}
        initial={{ left: '78%', top: '82%' }}
        animate={{ left: `${pos.x}%`, top: `${pos.y}%` }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        onPointerEnter={dodge}
        onPointerDown={dodge}
        onClick={giveUp ? yes : dodge}
      >
        {giveUp ? 'خب... باشه، بله 😅' : 'نه، ولم کن 😤'}
      </motion.button>
    </div>
  )
}

/* ---------- مرحله ۴: پایان پرولوگ ---------- */
function StepFinale() {
  return (
    <motion.div className="finale" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 120 }}>
      <b>{fa(AGE)}٪</b>
      <small>🔋 باتری اجتماعی شارژ شد</small>
    </motion.div>
  )
}

/* ---------- خود پرولوگ ---------- */
export function Prologue({ onDone, setBattery }: { onDone: () => void; setBattery: (n: number) => void }) {
  const [s, setS] = useState(0)
  const [line, setLine] = useState('')
  const [bump, setBump] = useState(0)
  const [readyFor, setReadyFor] = useState(-1)
  const [party, setParty] = useState(0)
  const p = usePoke()
  const timers = useRef<number[]>([])

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }, [])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const say = useCallback((t: string) => { setLine(t); setBump(b => b + 1) }, [])
  const advance = useCallback((to: number, ms: number) => later(() => setS(to), ms), [later])
  const celebrate = useCallback(() => setParty(k => k + 1), [])

  useEffect(() => {
    setBattery(BAT[s])
    say(Q[s])
    if (s === 4) {
      celebrate()
      later(onDone, 5600)
    }
  }, [s])

  const text = p.over ?? line
  const common: SP = { say, advance, celebrate }

  return (
    <section className="prologue">
      {party > 0 && <Confetti key={party} />}
      <div className="p-inner">
        <motion.div
          className="p-bubble"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
        >
          <Typewriter
            key={text}
            text={text}
            speed={22}
            onDone={() => { if (text === Q[s]) setReadyFor(s) }}
          />
        </motion.div>

        <motion.div initial={{ y: 260, opacity: 0, scale: 0.7 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 70, damping: 13 }}>
          <GeckoImg hero bump={bump + p.taps} onPoke={p.poke} />
        </motion.div>

        <div className="p-actions">
          <AnimatePresence mode="wait">
            {readyFor === s && (
              <motion.div
                key={s}
                className="p-step"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.35 }}
              >
                {s === 0 && <StepWho {...common} />}
                {s === 1 && <StepDay {...common} />}
                {s === 2 && <StepAge {...common} />}
                {s === 3 && <StepReady {...common} />}
                {s === 4 && <StepFinale />}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}