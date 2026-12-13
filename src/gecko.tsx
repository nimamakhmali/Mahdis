import { useEffect, useRef, useState } from 'react'
import { motion, useAnimationControls } from 'motion/react'
import { CONFIG } from './config'
import { Typewriter } from './components'
import { sfx } from './audio'

const pokes = [
  'آهای! من مارمولکم، اسباب‌بازی ضد استرس که نیستم! 😂🦎',
  'بسه دیگه! تمرکزم رو از دست دادم... البته از اولم تمرکز نداشتم!',
  'می‌دونی مارمولکا گاهی دمشون رو جا می‌ذارن؟ منم ممکنه خیلی چیزا یادم بره، ولی فعلاً اینجا رو یادم می‌مونه! 🦎',
  'یه سؤال مهم: اگه رئال و بایرن دوباره بازی کنن، قراره چند روز بایرنی رو اذیت کنین؟؟؟ 😂⚽',
  'هشدار: این مارمولک ممکنه گاهی بی‌دلیل سر و کلّه‌ش پیدا بشه. علتش هنوز در دست بررسیه! 🤫',
  'من که چیزی نمی‌گم... فقط امیدوارم امسال کلی اتفاق خوب منتظرت باشه. همین! ❄️',
]

export function usePoke() {
  const [taps, setTaps] = useState(0)
  const [over, setOver] = useState<string | null>(null)
  const timer = useRef<number>()
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const poke = () => {
    sfx.pop()
    const t = taps + 1
    setTaps(t)
    setOver(pokes[(t - 1) % pokes.length])
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOver(null), 3200)
  }
  return { over, poke, taps }
}

/** تصویر گکو؛ با layoutId از وسط صفحه به پایین صفحه پرواز می‌کند */
export function GeckoImg({
  hero,
  bump,
  onPoke,
  src = CONFIG.gecko,
}: {
  hero?: boolean
  bump: number
  onPoke: () => void
  src?: string
}) {
  const ctrl = useAnimationControls()
  const [bad, setBad] = useState(false) // اگه webp لود نشد، برگرد به png

  useEffect(() => {
    if (bump) ctrl.start({ scale: [1, 1.12, 0.96, 1], rotate: [0, -4, 3, 0], transition: { duration: 0.45 } })
  }, [bump])

  return (
    <motion.div
      layoutId="gecko"
      className={hero ? 'g g-hero' : 'g g-dock'}
      transition={{ type: 'spring', stiffness: 70, damping: 16 }}
    >
      <motion.div animate={ctrl} style={{ transformOrigin: '50% 90%' }}>
        <motion.img
          src={bad ? CONFIG.gecko : src}
          onError={() => setBad(true)}
          alt="گکو"
          className="g-img"
          draggable={false}
          onClick={onPoke}
          animate={{ y: [0, -6, 0], rotate: [0, 1.5, 0, -1.5, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          whileTap={{ scale: 0.94 }}
        />
      </motion.div>
    </motion.div>
  )
}

/** حالت پایین صفحه برای بقیه‌ی داستان (از صحنه‌ی «درخت خزان» به بعد) */
export function Dock({ say }: { say: string }) {
  const p = usePoke()
  const text = p.over ?? say
  return (
    <div className="dock">
      <GeckoImg bump={p.taps} onPoke={p.poke} src={CONFIG.geckoStory} />
      <motion.div
        className="bubble"
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.6 }}
      >
        <Typewriter key={text} text={text} speed={18} />
      </motion.div>
    </div>
  )
}

export function SoundButton({ on, toggle }: { on: boolean; toggle: () => void }) {
  return (
    <button className="icon-btn" onClick={toggle} aria-label="sound">
      {on ? '🔊' : '🔇'}
    </button>
  )
}