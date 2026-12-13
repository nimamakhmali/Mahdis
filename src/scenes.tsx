import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type PointerEvent as RPE } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useAnimationControls } from 'motion/react'
import { CONFIG } from './config'
import { Confetti, Typewriter, fa, type Mode } from './components'
import { audio, sfx } from './audio'
import { useBirthdayVideo, startBirthdayVideoDownload } from './video-preloader'


export type SceneProps = {
  next: () => void
  restart: () => void
  say: (s: string) => void
  setMode: (m: Mode) => void
}

const TOTAL = 6

/* ---------- ابزارهای مشترک ---------- */
function useLater() {
  const ids = useRef<number[]>([])
  useEffect(() => () => ids.current.forEach(clearTimeout), [])
  return useCallback((fn: () => void, ms: number) => {
    ids.current.push(window.setTimeout(fn, ms))
  }, [])
}

const Stage = ({ children }: { children: ReactNode }) => (
  <motion.div
    className="scene"
    initial={{ opacity: 0, y: 22 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -14, transition: { duration: 0.3 } }}
    transition={{ duration: 0.55 }}
  >
    {children}
  </motion.div>
)

const Head = ({ n, title, sub }: { n: number; title: string; sub?: string }) => (
  <header className="head">
    <span className="kicker">{fa(n)} / {fa(TOTAL)}</span>
    <h1>{title}</h1>
    {sub && <p className="sub">{sub}</p>}
  </header>
)

const NextBtn = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <motion.button className="btn" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} onClick={onClick}>
    {children}
  </motion.button>
)


function Bear({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden style={{ display: 'block', margin: '0 auto' }}>
      <g stroke="rgba(30,30,80,.25)" strokeWidth="1">
        <circle cx="15" cy="15" r="9" fill="#fff" /><circle cx="15" cy="15" r="4.6" fill="#ffd6e6" />
        <circle cx="49" cy="15" r="9" fill="#fff" /><circle cx="49" cy="15" r="4.6" fill="#ffd6e6" />
        <ellipse cx="32" cy="45" rx="16" ry="15" fill="#fbfaff" />
        <circle cx="32" cy="29" r="19" fill="#fff" />
      </g>
      <circle cx="12" cy="46" r="6" fill="#ff7a59" /><circle cx="52" cy="46" r="6" fill="#ff7a59" />
      <circle cx="24.5" cy="27" r="4" fill="#3f9bff" /><circle cx="39.5" cy="27" r="4" fill="#3f9bff" />
      <circle cx="24.5" cy="27" r="1.8" fill="#10205a" /><circle cx="39.5" cy="27" r="1.8" fill="#10205a" />
      <circle cx="25.5" cy="25.8" r="1.1" fill="#fff" /><circle cx="40.5" cy="25.8" r="1.1" fill="#fff" />
      <ellipse cx="32" cy="35" rx="7.5" ry="5.5" fill="#ece8ff" />
      <ellipse cx="32" cy="33" rx="2.6" ry="1.9" fill="#3a2a5a" />
      <path d="M28.5 37.5q3.5 3 7 0" stroke="#3a2a5a" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </svg>
  )
}


/* 
   ۱) درخت خزان
 */
const LEAF_SPOTS = [
  { x: 12, y: 35, r: -25 }, { x: 33, y: 21, r: 15 }, { x: 50, y: 11, r: -8 },
  { x: 68, y: 19, r: 30 }, { x: 85, y: 39, r: -20 }, { x: 23, y: 53, r: 40 },
  { x: 43, y: 40, r: 20 },
]
const LEAF_COLS = ['#f7c15a', '#f08a3c', '#e0a43a', '#ffd98a', '#e8833a', '#f5b04a', '#e9a23b']
const BRANCHES = [
  { d: 'M50 100 C50 86 49 72 50 52', w: 5 },
  { d: 'M50 72 C42 66 32 62 22 52', w: 2.8 },
  { d: 'M50 68 C58 62 70 58 84 42', w: 2.8 },
  { d: 'M50 58 C46 46 40 34 33 22', w: 2.4 },
  { d: 'M50 56 C54 44 62 32 68 19', w: 2.4 },
  { d: 'M50 52 C50 40 50 26 50 11', w: 2.2 },
  { d: 'M22 52 C16 46 13 40 12 35', w: 1.6 },
]

function LeafSvg({ c }: { c: string }) {
  return (
    <svg viewBox="0 0 64 64">
      <path d="M32 4C50 14 58 34 32 60 6 34 14 14 32 4Z" fill={c} />
      <path d="M32 12V58M32 30L44 22M32 40L20 32" stroke="rgba(0,0,0,.28)" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  )
}

const CAPS = [
  { x: 12, y: 34, r: 3 }, { x: 33, y: 21, r: 3.4 }, { x: 50, y: 10, r: 3.4 },
  { x: 68, y: 18, r: 3.4 }, { x: 84, y: 41, r: 3.2 }, { x: 22, y: 51, r: 3.4 },
  { x: 50, y: 51, r: 3 }, { x: 37, y: 62, r: 2.6 }, { x: 65, y: 57, r: 2.6 }, { x: 50, y: 71, r: 3.2 },
]

function TreeArt({ snow, pile }: { snow: boolean; pile: number[] }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <ellipse cx="50" cy="99" rx="46" ry="5" fill="rgba(0,0,0,.35)" />
      <g fill="none" strokeLinecap="round" stroke="#2b2575">
        {BRANCHES.map((b, i) => <path key={i} d={b.d} strokeWidth={b.w} />)}
      </g>
      <g fill="none" strokeLinecap="round" stroke="#5547b8" opacity=".55" transform="translate(-.5 0)">
        {BRANCHES.map((b, i) => <path key={i} d={b.d} strokeWidth={b.w * 0.25} />)}
      </g>
      {pile.map((li, i) => (
        <ellipse key={i} cx={28 + i * 9} cy={97.5 - (i % 2) * 1.2} rx="3.4" ry="1.5" fill={LEAF_COLS[li]}
          transform={`rotate(${(i % 3 - 1) * 18} ${28 + i * 9} 97)`}
          style={{ opacity: snow ? 0 : 1, transition: 'opacity 1.2s' }} />
      ))}
      {snow && (
        <>
          <motion.ellipse cx="50" cy="98.4" rx="40" ry="3.4" fill="#eef2ff"
            style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
            initial={{ scaleY: 0, opacity: 0 }} animate={{ scaleY: 1, opacity: 1 }}
            transition={{ delay: 3.5, duration: 4, ease: 'easeOut' }} />
          {CAPS.map((c, i) => (
            <motion.ellipse key={i} cx={c.x} cy={c.y - 0.6} rx={c.r} ry={c.r * 0.42} fill="#fff"
              style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
              initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 0.95 }}
              transition={{ delay: 3.2 + i * 0.45, scale: { type: 'spring', stiffness: 140, damping: 14 }, opacity: { duration: 0.4 } }} />
          ))}
        </>
      )}
    </svg>
  )
}

/* برگ‌ها بلند می‌شوند، ❄️ می‌شوند و برمی‌گردند + بارش آرام */
function Flurry({ n }: { n: number }) {
  const risers = Array.from({ length: n }, (_, i) => ({ x: 28 + i * 9, dx: (i % 2 ? 1 : -1) * (14 + i * 3), d: i * 0.25 }))
  const fallers = useMemo(() => Array.from({ length: 16 }, () => ({
    x: 4 + Math.random() * 92, s: 11 + Math.random() * 10, t: 6 + Math.random() * 5, d: 3 + Math.random() * 6, sw: (Math.random() - 0.5) * 40,
  })), [])
  return (
    <div className="flurry" aria-hidden>
      {risers.map((r, i) => (
        <motion.span key={'r' + i} className="flake-e" style={{ left: `${r.x}%`, fontSize: 18 }}
          initial={{ top: '95%', opacity: 0, scale: 0.4 }}
          animate={{ top: ['95%', '6%', '100%'], x: [0, r.dx, -r.dx * 0.6], opacity: [0, 1, 0], rotate: [0, 160, 320], scale: [0.4, 1.15, 0.8] }}
          transition={{ duration: 6, delay: r.d, times: [0, 0.4, 1], ease: 'easeInOut' }}>❄️</motion.span>
      ))}
      {fallers.map((f, i) => (
        <motion.span key={'f' + i} className="flake-e" style={{ left: `${f.x}%`, fontSize: f.s }}
          initial={{ top: '-6%', opacity: 0 }}
          animate={{ top: ['-6%', '104%'], x: [0, f.sw, -f.sw], opacity: [0, 0.9, 0.9, 0] }}
          transition={{ duration: f.t, delay: f.d, repeat: Infinity, ease: 'linear', times: [0, 0.1, 0.85, 1] }}>❄️</motion.span>
      ))}
    </div>
  )
}

export function Leaves({ next, say, setMode }: SceneProps) {
  const [got, setGot] = useState<number[]>([])
  const [open, setOpen] = useState<number | null>(null)
  const [snowing, setSnowing] = useState(false)
  const [ready, setReady] = useState(false)
  const taken = useRef(new Set<number>())
  const later = useLater()
  // اگر تعداد برگ‌های config با جایگاه‌های درخت (۶ تا) فرق کند، کمترینشان ملاک است
  const total = Math.min(CONFIG.leaves.length, LEAF_SPOTS.length)

  useEffect(() => { say('پاییز همه‌ی رازهاش رو روی شاخه‌ها جا گذاشته. بچینشون 🍂') }, [])

  const take = () => {
    if (open === null) return
    const i = open
    setOpen(null)                       // کارت بسته شود
    if (taken.current.has(i)) return
    taken.current.add(i)
    sfx.pop()
    navigator.vibrate?.(25)
    setGot(g => [...g, i])              // برگ از شاخه می‌افتد و می‌رود روی خاک
    const n = taken.current.size
    if (n === 3) say('نصفش رو داری. بقیه هم منتظرن 🍂')
    if (n === total) {
      later(() => { setSnowing(true); sfx.bell(); say('صبر کن... برگ‌ها دارن سبک میشن 🍂') }, 1200)
      later(() => setMode('snow'), 2800)
      later(() => say('تبدیل شدن به برف ❄️'), 4400)
      later(() => say('آذر یعنی همین: آخرین برگِ پاییز، اولین برفِ زمستون. تو دقیقاً روی همین مرز به دنیا اومدی 🍂❄️'), 7200)
      later(() => setReady(true), 9000)
    }
  }

  return (
    <Stage>
      <Head n={1} title={snowing ? 'اولین برف' : 'درخت خزان'} sub={snowing ? undefined : 'برگی که برق می‌زنه رو بچین'} />
      <div className="tree">
        <TreeArt snow={snowing} pile={got} />
        {snowing && <Flurry n={total} />}
        <AnimatePresence>
          {LEAF_SPOTS.slice(0, total).map((s, i) =>
            got.includes(i) ? null : (
              <motion.button
                key={i}
                className="leaf-btn"
                style={{ left: `${s.x}%`, top: `${s.y}%`, x: '-50%', y: '-50%' }}
                initial={{ scale: 0, opacity: 0, rotate: s.r }}
                animate={{ scale: 1, opacity: 1, rotate: [s.r - 7, s.r + 7, s.r - 7] }}
                exit={{ top: '93%', rotate: s.r + 220, opacity: 0, transition: { duration: 1.3, ease: 'easeIn' } }}
                transition={{
                  rotate: { duration: 3 + i * 0.4, repeat: Infinity, ease: 'easeInOut' },
                  scale: { delay: 0.3 + i * 0.12 },
                  opacity: { delay: 0.3 + i * 0.12 },
                }}
                whileTap={{ scale: 0.85 }}
                onClick={() => {
                  if (taken.current.has(i)) return   // برگِ در حال افتادن دیگر قابل انتخاب نیست
                  sfx.pop(); setOpen(i)
                }}
                aria-label="برگ"
              >
                <LeafSvg c={LEAF_COLS[i]} />
              </motion.button>
            )
          )}
        </AnimatePresence>
      </div>
      {!snowing && <div className="count">🍂 {fa(got.length)} / {fa(total)}</div>}
      {ready && <NextBtn onClick={next}>یه چیز کوچیک پیدا کردم 🔮</NextBtn>}
      {createPortal(
        <AnimatePresence>
          {open !== null && (
            <motion.div className="note-wrap" onClick={() => setOpen(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.div className="note" onClick={e => e.stopPropagation()} initial={{ scale: 0.8, rotate: -4, y: 30 }} animate={{ scale: 1, rotate: 0, y: 0 }} exit={{ scale: 0.8, opacity: 0 }}>
                <div className="note-leaf"><LeafSvg c={LEAF_COLS[open]} /></div>
                <span className="note-tag">{CONFIG.leaves[open].tag}</span>
                <p>{CONFIG.leaves[open].text}</p>
                <button className="btn" onClick={take}>برش دارم 🍂</button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </Stage>
  )
}

/* =====================================================
   ۲) گوی برفی
===================================================== */
const Pine = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-1" y="0" width="2" height="5" fill="#2a1d4d" />
    <polygon points="0,-18 -8,-6 8,-6" fill="#17408a" />
    <polygon points="0,-12 -10,2 10,2" fill="#1b4a9c" />
    <polygon points="0,-18 -3.2,-13 3.2,-13" fill="#fff" />
    <polygon points="0,-12 -4,-6.5 4,-6.5" fill="#fff" opacity=".9" />
  </g>
)

function GlobeArt({ lit }: { lit: boolean }) {
  return (
    <svg className="globe-art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#25318f" /><stop offset="1" stopColor="#0b1040" />
        </linearGradient>
        <radialGradient id="glamp">
          <stop offset="0" stopColor="#ffd98a" stopOpacity=".9" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="100" height="100" fill="url(#gsky)" />
      {[[14, 14], [30, 8], [52, 16], [72, 10], [86, 22], [40, 26]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r=".7" fill="#fff" opacity=".7" />
      ))}
      <ellipse cx="50" cy="108" rx="78" ry="34" fill="#e6ecff" />
      <ellipse cx="14" cy="98" rx="38" ry="14" fill="#cdd7ff" />
      <Pine x={16} y={77} />
      <Pine x={29} y={79} s={0.75} />
      <Pine x={86} y={77} s={1.1} />
      {/* لامپ */}
      <circle cx="70" cy="51" r="11" fill="url(#glamp)" opacity=".55" />
      <circle className={`glow ${lit ? 'on' : ''}`} cx="70" cy="51" r="26" fill="url(#glamp)" />
      <ellipse className={`glow ${lit ? 'on' : ''}`} cx="62" cy="76" rx="18" ry="3" fill="#ffd98a" opacity=".35" />
      <rect x="69.5" y="52" width="1" height="23" fill="#2a1d4d" />
      <circle cx="70" cy="51" r="2.2" fill="#ffe7a8" />
      {/* نیمکت */}
      <rect x="40" y="65" width="22" height="1.6" rx=".8" fill="#4b2f6e" />
      <rect x="40" y="70" width="22" height="2" rx=".8" fill="#5a3a82" />
      <rect x="42" y="72" width="1.4" height="4" fill="#3a2458" />
      <rect x="58.6" y="72" width="1.4" height="4" fill="#3a2458" />
      {/* مارمولک کوچولو روی نیمکت */}
      <ellipse cx="45" cy="67.8" rx="3.4" ry="2.1" fill="#5ecb6a" />
      <path d="M41.8 68.6 C38 69 38 66 40 66" stroke="#5ecb6a" strokeWidth="1" fill="none" strokeLinecap="round" />
      <circle cx="46.4" cy="66.6" r=".8" fill="#fff" /><circle cx="46.6" cy="66.6" r=".35" fill="#111" />
    </svg>
  )
}

export function Globe({ next, say }: SceneProps) {
  const cv = useRef<HTMLCanvasElement>(null)
  const kick = useRef<() => void>(() => {})
  const count = useRef(0)
  const acc = useRef(0)
  const lastP = useRef<{ x: number; y: number } | null>(null)
  const ctrl = useAnimationControls()
  const later = useLater()
  const [shakes, setShakes] = useState(0)
  const [lit, setLit] = useState(false)
  const need = 4

  useEffect(() => { say('اینو از یه ویترین برداشتم. (پولشو بعداً میدم.) تکونش بده 🤫') }, [])

  useEffect(() => {
    const c = cv.current!
    const ctx = c.getContext('2d')!
    const S = 260
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    c.width = S * dpr; c.height = S * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const fl = Array.from({ length: 110 }, () => {
      const base = 0.25 + Math.random() * 0.45
      return { x: Math.random() * S, y: Math.random() * S, vx: 0, vy: base, base, r: 1 + Math.random() * 2.2, ph: Math.random() * 6 }
    })
    kick.current = () => fl.forEach(f => {
      f.vx = Math.max(-4, Math.min(4, f.vx + (Math.random() - 0.5) * 6))
      f.vy = -(1.2 + Math.random() * 2.6)          // سرعت را «می‌گذاریم»، جمع نمی‌کنیم
    })
    let raf = 0
    const loop = () => {
      ctx.clearRect(0, 0, S, S)
      ctx.fillStyle = '#fff'
      for (const f of fl) {
        f.ph += 0.03
        f.vx *= 0.96
        f.vy += (f.base - f.vy) * 0.045
        f.x += f.vx + Math.sin(f.ph) * 0.25
        f.y += f.vy
        if (f.y < 0) { f.y = 0; f.vy = Math.abs(f.vy) * 0.25 }   // سقفِ شیشه
        if (f.y > S + 4) { f.y = -4; f.x = Math.random() * S }
        if (f.x < -4) f.x = S + 4
        if (f.x > S + 4) f.x = -4
        ctx.globalAlpha = 0.9
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fill()
      }
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [])

  const doShake = () => {
    kick.current()
    sfx.shake()
    ctrl.start({ rotate: [0, -7, 7, -5, 5, 0], x: [0, -8, 8, -5, 5, 0], transition: { duration: 0.55 } })
    if (count.current >= need) return
    count.current += 1
    setShakes(count.current)
    if (count.current === 2) say('ببین چقدر همه‌چی آروم میشه... وقتی ولش می‌کنی.')
    if (count.current === need) {
      later(() => { setLit(true); sfx.bell(); say('اینو روی پایه‌ش حک کرده بودن. ربطی به من نداره 😇') }, 2400)
    }
  }

  return (
    <Stage>
      <Head n={2} title="گوی برفی" sub={lit ? undefined : 'تکونش بده؛ آروم ولی با اعتماد به نفس'} />
      <div className="globe-wrap">
        <motion.div
          className="globe"
          animate={ctrl}
          onPointerDown={e => { lastP.current = { x: e.clientX, y: e.clientY }; acc.current = 0; doShake() }}
          onPointerMove={e => {
            const lp = lastP.current
            if (!lp) return
            acc.current += Math.hypot(e.clientX - lp.x, e.clientY - lp.y)
            lastP.current = { x: e.clientX, y: e.clientY }
            if (acc.current > 220) { acc.current = 0; doShake() }
          }}
          onPointerUp={() => { lastP.current = null }}
          onPointerLeave={() => { lastP.current = null }}
        >
          <GlobeArt lit={lit} />
          <canvas ref={cv} className="globe-snow" />
          <div className="globe-shine" />
        </motion.div>
        <div className="globe-base"><span className={lit ? 'on' : ''}>{lit ? 'نیمکت دونفره — حرف زدن اختیاریه' : '· · ·'}</span></div>
      </div>
      <div className="flakes">
        {Array.from({ length: need }).map((_, i) => <i key={i} className={i < shakes ? 'on' : ''}>❄</i>)}
      </div>
      {lit && <NextBtn onClick={next}>پیش به سوی ستاره‌ها ✨</NextBtn>}
    </Stage>
  )
}


/* =====================================================
   ۳) آتشِ آذر + قوریه‌ی ستاره‌ها
===================================================== */
/* =====================================================
   ۳) آتشِ آذر + فال حافظ
===================================================== */
const SKY_STARS = [
  { x: 22, y: 34 }, { x: 36, y: 46 }, { x: 32, y: 68 }, { x: 50, y: 78 },
  { x: 72, y: 70 }, { x: 80, y: 52 }, { x: 60, y: 40 }, { x: 46, y: 22 },
]
const FEEDS = 4
const SKY_K = 0.6   // ستاره‌ها فقط در ۶۰٪ بالای کادر می‌نشینند
const FIRE_LINES = [
  'جان گرفت 🔥 ببین جرقه‌ها کجا میرن...',
  'دوتای دیگه هم رفتن بالا. دارن ستاره میشن 👀',
  'آتیش داره از برف قوی‌تر میشه. آذر یعنی همین.',
  'آخری...',
]

const FAL = [
  {
    v: ['یوسف گم‌گشته بازآید به کنعان غم مخور', 'کلبه‌ی احزان شود روزی گلستان غم مخور'],
    t: 'یعنی هر چی گم شده برمی‌گرده. حتی پروژه‌هایی که معلوم نیست کی تموم میشن 😅',
  },
  {
    v: ['صبحدم مرغ چمن با گل نوخاسته گفت', 'ناز کم کن که در این باغ بسی چون تو شکفت'],
    t: 'گلِ نوخاسته یعنی تو، ۲۲ سالگیِ تازه. مرغ چمن میگه ناز کم کن؛ ولی من میگم امروز ناز کن، حقته 😌',
  },
  {
    v: ['سال‌ها دل طلب جام جم از ما می‌کرد', 'وانچه خود داشت ز بیگانه تمنا می‌کرد'],
    t: 'یعنی چیزی که دنبالش می‌گردی از اول پیش خودت بوده. اعتماد به نفس رو بیخودی از بقیه نخواه.',
  },
  {
    v: ['دوش دیدم که ملایک در میخانه زدند', 'گل آدم بسرشتند و به پیمانه زدند'],
    t: 'یعنی ازت با دقتِ خاصی ساختن، و تاریخ تحویلش ۲۳ آذر بوده. من شاهد بودم (تقریباً).',
  },
  {
    v: ['مژده‌ی وصل تو کو کز سر جان برخیزم', 'طایر قدسم و از دام جهان برخیزم'],
    t: 'خبر خوب در راهه: یه سفر، یه جاده‌ی قشنگ، و برفی که مدت‌ها منتظرش بودی ❄️',
  },
]

function Sparks() {
  const s = useMemo(() => Array.from({ length: 10 }, () => ({
    dx: (Math.random() - 0.5) * 90, dy: -(70 + Math.random() * 90), d: Math.random() * 0.2, sz: 2 + Math.random() * 3,
  })), [])
  return (
    <>
      {s.map((p, i) => (
        <motion.i key={i} className="spark" style={{ width: p.sz, height: p.sz }}
          initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: p.dx, y: p.dy, opacity: 0 }}
          transition={{ duration: 1.2, delay: p.d, ease: 'easeOut' }} />
      ))}
    </>
  )
}

export function Fire({ next, say }: SceneProps) {
  const [level, setLevel] = useState(0)
  const [flying, setFlying] = useState<number[]>([])
  const [bursts, setBursts] = useState<number[]>([])
  const [done, setDone] = useState(false)               // کتاب از خاکستر درآمد
  const [fal, setFal] = useState<number | null>(null)   // بیتِ انتخاب‌شده
  const [ready, setReady] = useState(false)
  const fed = useRef(0)
  const later = useLater()
  const lit = level * 2
  const bits = useMemo(() => Array.from({ length: 12 }, () => ({
    x: Math.random() * 100, s: 9 + Math.random() * 8, t: 6 + Math.random() * 5, d: -Math.random() * 8,
  })), [])

  useEffect(() => { say('آتیش داره خاموش میشه 🥶 من از سرما متنفرم... ولی امشب اینجا ایستادم. برگ‌هات رو بنداز توش.') }, [])

  const feed = () => {
    if (fed.current >= FEEDS) return
    const k = fed.current
    fed.current = k + 1
    const id = k + 1
    setFlying(f => [...f, id])
    sfx.pop()
    later(() => {
      setFlying(f => f.filter(v => v !== id))
      setBursts(b => [...b, id])
      later(() => setBursts(b => b.filter(v => v !== id)), 1600)
      setLevel(k + 1)
      sfx.note(k)
      navigator.vibrate?.(25)
      say(FIRE_LINES[k])
      if (k === FEEDS - 1) {
        later(() => {
          sfx.bell(); setDone(true)
          say('از توی خاکستر یه چیزی پیدا شد... 📖 نیتت رو بکن (به من نگو) و بازش کن.')
        }, 2600)
      }
    }, 750)
  }

  const openBook = () => {
    if (fal !== null) return
    setFal(Math.floor(Math.random() * FAL.length))
    sfx.bell(); navigator.vibrate?.(30)
    say('حافظ هیچ‌وقت توضیح نمیده؛ پس تعبیرش با منه 😌 (یلدا نزدیکه، ولی فال که تاریخ انقضا نداره 🍉)')
    later(() => setReady(true), 3500)
  }

  return (
    <Stage>
      <Head
        n={3}
        title={!done ? 'آتیشِ آذر' : fal === null ? 'یه چیزی تو خاکستره' : 'فالِ آذر'}
        sub={done ? undefined : level === 0 ? 'برگ‌ها رو بنداز توی آتیش' : 'ادامه بده'}
      />

      <div className={`camp ${done ? 'small' : ''}`}>
        {bits.map((b, i) => (
          <span key={i} className="fsnow" style={{ left: `${b.x}%`, fontSize: b.s, animationDuration: `${b.t}s`, animationDelay: `${b.d}s` }}>❄</span>
        ))}

        {SKY_STARS.slice(0, lit).map((p, i) => (
          <motion.i key={i} className="fstar"
            initial={{ left: '50%', top: '78%', scale: 0.3, opacity: 0.9 }}
            animate={{ left: `${p.x}%`, top: `${p.y * SKY_K}%`, scale: 1, opacity: 1 }}
            transition={{ duration: 1.6, ease: 'easeOut', delay: i % 2 ? 0.15 : 0 }} />
        ))}

        <div className="camp-snow" />
        <div className="fire-wrap" onClick={feed}>
          <motion.i className="fire-glow" animate={{ opacity: 0.25 + level * 0.18, scale: 0.7 + level * 0.3 }} />
          <motion.div className="fire" style={{ transformOrigin: '50% 100%' }}
            animate={{ scale: 0.42 + level * 0.28, opacity: 0.75 + level * 0.06 }}>
            <i className="fl f1" /><i className="fl f2" /><i className="fl f3" />
          </motion.div>
          <div className="logs" />
        </div>

        {bursts.map(b => <Sparks key={b} />)}
        <div className="leaf-pile">{'🍂'.repeat(Math.max(0, FEEDS - level))}</div>
        {flying.map(id => (
          <motion.span key={id} className="fly-leaf"
            initial={{ left: '14%', top: '86%', opacity: 1, scale: 1, rotate: 0 }}
            animate={{ left: ['14%', '34%', '50%'], top: ['86%', '46%', '72%'], opacity: [1, 1, 0], scale: [1, 1.2, 0.4], rotate: [0, 200, 420] }}
            transition={{ duration: 0.75, ease: 'easeIn', times: [0, 0.5, 1] }}>🍂</motion.span>
        ))}
      </div>

      {level < FEEDS && <button className="btn" onClick={feed}>برگ بنداز تو آتیش 🍂</button>}

      {done && fal === null && (
        <motion.button className="hbook" onClick={openBook} aria-label="باز کردن دیوان"
          initial={{ opacity: 0, y: 30, scale: 0.7 }} animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 110, damping: 12 }}>
          <b>دیوان حافظ</b>
          <small>نیتت رو بکن، بعد بزن</small>
        </motion.button>
      )}

      {fal !== null && (
        <motion.div className="fal" initial={{ opacity: 0, scale: 0.85, rotateX: 40 }} animate={{ opacity: 1, scale: 1, rotateX: 0 }}
          transition={{ type: 'spring', stiffness: 100, damping: 14 }}>
          <small className="fal-k">فالِ {CONFIG.name}</small>
          <motion.p className="fal-v" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.8 }}>{FAL[fal].v[0]}</motion.p>
          <i className="fal-dot">✦</i>
          <motion.p className="fal-v" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4, duration: 0.8 }}>{FAL[fal].v[1]}</motion.p>
          <motion.div className="fal-t" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.4 }}>
            <b>تعبیرِ گکو 🦎</b>{FAL[fal].t}
          </motion.div>
        </motion.div>
      )}

      {ready && <NextBtn onClick={next}>بریم زمین؛ فریبرز منتظره 🧸⚽</NextBtn>}
    </Stage>
  )
}

/* =====================================================
   ۴) پنالتی علیه فریبرز
===================================================== */
const GOAL = { l: 18, w: 64, t: 16, h: 30 }       // درصدِ میدان
type Zone = 'l' | 'c' | 'r'
const zoneOf = (px: number): Zone => (px < 0.36 ? 'l' : px > 0.64 ? 'r' : 'c')
const SHOTS = 3

const GOAL_LINES = [
  'گوووول! 👏 جود بلینگهام همین الان از جاش بلند شد (توی ذهن من).',
  'دقیق و بی‌رحم. فریبرز هنوز داره فکر می‌کنه کجا پرید.',
  'گوووول! فریبرز رسماً متوقف شد 🧸💥',
]
const SAVE_LINES = [
  'فریبرز گرفت! 🧸🧤 عروسکه، ولی خیلی خودش رو جدی گرفته.',
  'دوباره فریبرز؟! این پنبه‌ها چرا اینقدر چسبنده‌ان؟',
]

export function Penalty({ next, say }: SceneProps) {
  const [n, setN] = useState(0)
  const [phase, setPhase] = useState<'aim' | 'fly' | 'goal' | 'save' | 'end'>('aim')
  const [tgt, setTgt] = useState({ x: 50, y: 30 })
  const [dive, setDive] = useState<Zone | null>(null)
  const [res, setRes] = useState<('g' | 's')[]>([])
  const [overturned, setOverturned] = useState(false)
  const [pose, setPose] = useState(false)
  const [ready, setReady] = useState(false)
  const later = useLater()

  useEffect(() => {
    say('امشب به‌جای برنابئو: تو، من و فریبرز؛ دروازه‌بانِ عروسکیِ تیم رقیب 🧸 هر جای دروازه رو بزن. سه تا شوت داری.')
  }, [])

  const shoot = (e: RPE<HTMLButtonElement>) => {
    if (phase !== 'aim') return
    const r = e.currentTarget.getBoundingClientRect()
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    const x = GOAL.l + px * GOAL.w
    const y = GOAL.t + py * GOAL.h
    const sz = zoneOf(px)
    const all: Zone[] = ['l', 'c', 'r']
    // شوتِ آخر همیشه گل است؛ فریبرز آخرش عروسک است!
    const pool = n === SHOTS - 1 ? all.filter(z => z !== sz) : all
    const dz = pool[Math.floor(Math.random() * pool.length)]
    const saved = dz === sz
    const shot = n

    setTgt({ x, y }); setDive(dz); setPhase('fly'); sfx.shoot()
    navigator.vibrate?.(20)

    later(() => {
      if (saved) {
        setPhase('save'); sfx.nope(); say(SAVE_LINES[shot] ?? SAVE_LINES[0])
      } else {
        setPhase('goal'); sfx.clap(); navigator.vibrate?.([30, 40, 60]); say(GOAL_LINES[shot] ?? GOAL_LINES[0])
      }
      setRes(r => [...r, saved ? 's' : 'g'])
    }, 800)

    later(() => {
      const goals = res.filter(v => v === 'g').length + (saved ? 0 : 1)
      if (shot + 1 < SHOTS) {
        setN(shot + 1); setPhase('aim'); setDive(null)
        if (shot === 0) say('راستی، یه خبر: کسی که منو فرستاده توی فوتبال‌دستی «دشمنِ» توئه. ولی امشب آتش‌بس اعلام شده 🏳️')
        if (shot === 1) say('شوت آخر. بلینگهام شوت مهم رو همیشه با اعتماد به نفس می‌زنه 😌')
      } else {
        setN(SHOTS); setPhase('end'); setDive(null)
        say(goals === SHOTS
          ? 'سه از سه! فریبرز رسماً استعفا داد 🧸'
          : `نتیجه‌ی میدانی ${fa(goals)} بر ${fa(SHOTS - goals)}. بذار VAR هم نظرش رو بده...`)
        later(() => {
          setOverturned(true)
          if (goals < SHOTS) { sfx.bell(); say('VAR: فریبرز عروسکه و عروسک حق مهار نداره. همه‌ی مهارها لغو شد. ۳ بر ۰ به نفع تو 😎') }
        }, 2600)
        later(() => setReady(true), 4600)
      }
    }, 2500)
  }

  const goalsNow = res.filter(v => v === 'g').length
  const shown = overturned ? [SHOTS, 0] : [goalsNow, res.length - goalsNow]
  const home = phase === 'aim' || phase === 'end'

  const keeperAnim =
    dive === 'l' ? { x: '-190%', y: '-8%', rotate: -75 } :
    dive === 'r' ? { x: '190%', y: '-8%', rotate: 75 } :
    dive === 'c' ? { x: '0%', y: '-70%', rotate: 0, scale: 1.25 } :
    { x: '0%', y: '0%', rotate: 0, scale: 1 }

  const ballAnim = home
    ? { left: '50%', top: '80%', scale: 1, rotate: 0 }
    : phase === 'save'
      ? { left: `${tgt.x + (tgt.x < 50 ? -9 : 9)}%`, top: `${tgt.y + 26}%`, scale: 0.8, rotate: 540 }
      : { left: `${tgt.x}%`, top: ['80%', `${(80 + tgt.y) / 2}%`, `${tgt.y}%`], scale: [1, 0.78, 0.55], rotate: [0, 360, 720] }

  return (
    <Stage>
      <Head n={4} title="فریبرز در دروازه" sub={phase === 'end' ? undefined : 'روی دروازه بزن؛ هر جا که دوست داری'} />

      <div className="arena">
        <div className="stands" />
        <i className={`lone ${phase === 'goal' || pose ? 'cheer' : ''}`} />
        <i className="flood l" /><i className="flood r" />
        <i className="beam l" /><i className="beam r" />
        <div className="turf" />
        <div className="box" /><div className="box b2" />

        <motion.div
          className="goal"
          style={{ left: `${GOAL.l}%`, right: 'auto', width: `${GOAL.w}%`, top: `${GOAL.t}%`, height: `${GOAL.h}%` }}
          animate={phase === 'goal' ? { scaleY: [1, 1.12, 0.97, 1], scaleX: [1, 1.05, 1] } : {}}
          transition={{ duration: 0.6 }}
        />

        <motion.div
          className="keeper"
          style={{ left: `${GOAL.l + GOAL.w / 2}%`, top: `${GOAL.t + GOAL.h - 15}%`, marginLeft: -20 }}
          animate={keeperAnim}
          transition={{ type: 'spring', stiffness: 220, damping: 14, delay: dive ? 0.12 : 0 }}
        >
          <Bear size={40} /><small>فریبرز</small>
        </motion.div>

        <i className="spot" />
        <motion.div
          className="ball"
          style={{ x: '-50%', y: '-50%' }}
          initial={{ left: '50%', top: '80%', scale: 1 }}
          animate={ballAnim}
          transition={{ duration: home ? 0.5 : 0.8, ease: 'easeOut' }}
        >⚽</motion.div>

        <button
          className={`net-target ${phase === 'aim' ? 'live' : ''}`}
          style={{ left: `${GOAL.l}%`, top: `${GOAL.t}%`, width: `${GOAL.w}%`, height: `${GOAL.h}%` }}
          onPointerDown={shoot}
          disabled={phase !== 'aim'}
          aria-label="شوت"
        />
      </div>

      <div className="shots">
        {Array.from({ length: SHOTS }).map((_, i) => (
          <i key={i} className={res[i] ?? ''}>{res[i] === 'g' ? '⚽' : res[i] === 's' ? '🧤' : '·'}</i>
        ))}
      </div>

      {phase === 'end' && (
        <motion.div className="board" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <div><small>مهدیس</small><span>🦎</span></div>
          <b>{fa(shown[0])}</b><b>:</b><b>{fa(shown[1])}</b>
          <div><small>فریبرز</small><span>🧸</span></div>
        </motion.div>
      )}

      {pose && <Confetti />}
      {pose && (
        <motion.div className="bigpose" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 10 }}>🙌</motion.div>
      )}

      {ready && !pose && (
        <button className="btn ghost" onClick={() => {
          setPose(true); sfx.clap(); navigator.vibrate?.([40, 40, 80])
          say('دست‌ها باز، سر بالا: این ژستِ جشنِ جود بلینگهامه. از امشب، ژستِ توئه 😎')
        }}>ژستِ جشنِ بلینگهام 🙌</button>
      )}
      {ready && <NextBtn onClick={next}>بریم سراغ شمع‌ها 🕯️</NextBtn>}
    </Stage>
  )
}
/* =====================================================
   ۵) شمع و آرزو و فانوس
===================================================== */
export function Cake({ next, say }: SceneProps) {
  const [phase, setPhase] = useState<'blow' | 'wish' | 'sent'>('blow')
  const [text, setText] = useState('')
  const [mic, setMic] = useState(false)
  const [ready, setReady] = useState(false)
  const blown = useRef(false)
  const stopMic = useRef<() => void>(() => {})
  const later = useLater()
  const canMic = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
  const listening = useRef(false)
  const alive = useRef(true)
  const meter = useRef<HTMLElement>(null)



  useEffect(() => {
    alive.current = true
    say('یه آرزو توی ذهنت بساز. شمع‌ها منتظرن.')
    return () => { alive.current = false; stopMic.current() }
  }, [])

  const blow = () => {
    if (blown.current) return
    blown.current = true
    stopMic.current()
    sfx.blow()
    setPhase('wish')
    say('آرزوت رو برای هیچ‌کس نخون. فقط برای آسمون بنویس. من چشمام بسته‌ست 🙈')
  }

  const listen = async () => {
    if (listening.current || blown.current) return
    listening.current = true

    // AudioContext باید داخل همان لمس ساخته شود (iOS)
    const AC = window.AudioContext || (window as any).webkitAudioContext
    const actx: AudioContext = new AC()
    actx.resume().catch(() => {})

    let stream: MediaStream | null = null
    let raf = 0
    const cleanup = () => {
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach(t => t.stop())
      actx.close().catch(() => {})
      listening.current = false
      setMic(false)
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
      if (!alive.current || blown.current) { cleanup(); return }
      await actx.resume().catch(() => {})

      const src = actx.createMediaStreamSource(stream)
      const an = actx.createAnalyser()
      an.fftSize = 1024
      src.connect(an)
      const buf = new Uint8Array(an.fftSize)

      stopMic.current = cleanup
      setMic(true)
      say('یه ثانیه سکوت... بعد فوت کن 🤫')

      const t0 = performance.now()
      let base = 0, nBase = 0, hits = 0, thr = 0.05, announced = false
      const tick = () => {
        an.getByteTimeDomainData(buf)
        let s = 0
        for (const v of buf) { const d = (v - 128) / 128; s += d * d }
        const rms = Math.sqrt(s / buf.length)
        const t = performance.now() - t0

        if (t < 700) {                                   // سنجش صدای محیط
          base = (base * nBase + rms) / (nBase + 1); nBase++
        } else {
          if (!announced) { announced = true; say('حالا فوت کن! 💨 (نزدیک میکروفون)') }
          thr = Math.max(0.05, Math.min(base, 0.08) * 3)
          hits = rms > thr ? hits + 1 : Math.max(0, hits - 1)
          if (hits >= 5) { blow(); return }
        }
        if (meter.current) meter.current.style.width = `${Math.min(100, (rms / thr) * 60)}%`
        raf = requestAnimationFrame(tick)
      }
      tick()
    } catch {
      cleanup()
      say('میکروفون اجازه نداد 😅 با دکمه فوت کن.')
    }
  }

  const send = () => {
    if (phase !== 'wish') return
    sfx.bell()
    setPhase('sent')
    say('رفت. دیگه مال آسمونه ✨')
    later(() => setReady(true), 5200)
  }

  const out = phase !== 'blow'

  return (
    <Stage>
      <Head n={5} title="وقتِ شمع‌ها" sub={phase === 'blow' ? 'فوت کن، یا فقط بزن روی کیک' : phase === 'wish' ? 'حالا بنویس' : undefined} />

      <div className="cake3d" onClick={blow}>
        <div className="num-candles">
          {fa(CONFIG.age).split('').map((d, i) => (
            <span key={i} className="numcandle">
              {d}
              {!out && <i className="flame" />}
              {out && <i className="smoke" style={{ animationDelay: `${i * 0.2}s` }} />}
            </span>
          ))}
        </div>
        <div className="tier top"><b>HALA MADRID</b></div>
        <div className="tier bot" />
        <div className="plate" />
      </div>

      {phase === 'blow' && (
        <div className="row">
          <button className="btn" onClick={blow}>فوت کن 💨</button>
          {canMic && !mic && <button className="btn ghost" onClick={listen}>با میکروفون 🎤</button>}
          {mic && <div className="mic-meter"><i ref={meter} /></div>}
        </div>
      )}

      {phase === 'wish' && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <textarea className="wish" rows={2} maxLength={70} value={text} onChange={e => setText(e.target.value)}
            placeholder="آرزوت... (اختیاریه؛ فقط آسمون می‌خونه)" />
          <button className="btn" onClick={send}>بفرستش بالا 🏮</button>
        </motion.div>
      )}

      {ready && <NextBtn onClick={next}>یه نامه رسیده ✉️</NextBtn>}

      {createPortal(
        <>
          <motion.div className="dim" initial={{ opacity: 0 }} animate={{ opacity: out ? 1 : 0 }} transition={{ duration: 1.4 }} />
          {phase === 'sent' && (
            <div className="lantern-layer">
              <motion.div
                className="lantern"
                initial={{ y: 0, scale: 1, opacity: 0 }}
                animate={{ y: '-80vh', scale: 0.3, opacity: [0, 1, 1, 0.9, 0] }}
                transition={{ duration: 7, ease: 'easeOut', times: [0, 0.08, 0.6, 0.85, 1] }}
              >
                <div className="lantern-body" />
                <p>{text}</p>
              </motion.div>
            </div>
          )}
        </>,
        document.body
      )}
    </Stage>
  )
}

/* =====================================================
   ۶) نامه + هدیه + ویدیو
===================================================== */
function Gift({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <button className={`gift ${open ? 'open' : ''}`} onClick={onClick} aria-label={open ? 'پخش' : 'باز کردن هدیه'}>
      <span className="rays" />
      <span className="g-box" />
      <span className="g-lid"><i className="bow" /></span>
      <span className="g-play" />
    </button>
  )
}


function Cinema({ onClose, onEnded }: { onClose: () => void; onEnded: () => void }) {
  const ref = useRef<HTMLVideoElement>(null)
  const dl = useBirthdayVideo()
  const [needTap, setNeedTap] = useState(false)
  const [ended, setEnded] = useState(false)
  const [waiting, setWaiting] = useState(true)
  const [err, setErr] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    audio.duck(true)
    return () => audio.duck(false)
  }, [])

  const play = () => { ref.current?.play().catch(() => setNeedTap(true)) }

  const replay = () => {
    const v = ref.current
    if (!v) return
    v.currentTime = 0
    play()
    setEnded(false)
  }

  const retry = () => {
    setErr(false); setWaiting(true); setNeedTap(false)
    void startBirthdayVideoDownload().catch(() => {})
    setAttempt(a => a + 1)          // با key، تگ video از نو ساخته می‌شود
  }

  const pct = dl.total > 0 ? Math.min(100, Math.round((dl.loaded / dl.total) * 100)) : 0

  return createPortal(
    <motion.div className="cinema" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button className="x" onClick={onClose} aria-label="بستن">✕</button>

      {err ? (
        <div className="screen">
          <p className="vid-err">ویدیو باز نشد 🤍<br /><small>اینترنت رو چک کن و دوباره امتحان کن</small></p>
          <button className="btn" onClick={retry}>تلاش مجدد ↻</button>
        </div>
      ) : (
        <motion.div className="screen" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 120, damping: 16 }}>
          <video
            key={attempt}
            ref={ref}
            src={dl.url}
            playsInline
            controls
            controlsList="nodownload"
            preload="auto"
            onLoadedMetadata={play}
            onCanPlay={() => setWaiting(false)}
            onPlaying={() => { setWaiting(false); setNeedTap(false) }}
            onWaiting={() => setWaiting(true)}
            onError={() => setErr(true)}
            onEnded={() => { setEnded(true); onEnded() }}
          />
          {waiting && !needTap && (
            <div className="vid-wait">
              دارم سورپرایز رو آماده می‌کنم 🤍{pct > 0 && <> {fa(pct)}٪</>}
            </div>
          )}
          {needTap && <button className="big-play" onClick={play} aria-label="پخش" />}
        </motion.div>
      )}

      {ended && (
        <motion.div className="after" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <button className="btn ghost" onClick={replay}>دوباره ببین ↺</button>
          <button className="btn" onClick={onClose}>🤍</button>
        </motion.div>
      )}
    </motion.div>,
    document.body
  )
}

function Certificate() {
  const date = CONFIG.issueDate
  return (
    <motion.div className="cert" initial={{ opacity: 0, y: 24, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 90, damping: 14 }}>
      <small className="cert-org">وزارتِ امورِ پاییز و زمستان </small>
      <h2>گواهینامه‌ی ورود به {fa(CONFIG.age)} سالگی</h2>
      <p className="cert-body">
        بدین‌وسیله گواهی می‌شود که<br />
        <b>{CONFIG.name}🤍</b><br />
        متولد آذر، ساکنِ مرزِ پاییز و زمستان، با موفقیت از {fa(CONFIG.age - 1)} سالگی عبور کرده و رسماً وارد {fa(CONFIG.age)} سالگی شده است.
      </p>
      <ul className="cert-list">
        <li>✓ مجاز به خندیدنِ از ته دل، بدون دلیل</li>
        <li>✓ مجاز به هواداری رئال؛ دیگران مجاز به تحمل</li>
        <li>✓ مجاز به غیب‌شدن وقتی باتری اجتماعی صفره 🔋</li>
        <li>✗ ممنوع از ناامیدی و حس بد</li>
        <li>✗ ممنوع از زدن گل به فریبرز 🧸</li>
      </ul>
      <div className="cert-foot">
        <div><small>تاریخ صدور</small><b>{date}</b></div>
        <div className="cert-sign">
          <img src={CONFIG.gecko} alt="" />
          <small>امضا: گکو</small>
        </div>
      </div>
      <i className="cert-seal">✦</i>
    </motion.div>
  )
}


export function Finale({ restart, say }: SceneProps) {
  const [st, setSt] = useState<'env' | 'opening' | 'letter'>('env')
  const [idx, setIdx] = useState(0)
  const [skip, setSkip] = useState(false)
  const [gift, setGift] = useState(false)
  const [vid, setVid] = useState(false)
  const [watched, setWatched] = useState(false)
  const later = useLater()
  const paras = CONFIG.letter
  const done = skip || idx >= paras.length

  useEffect(() => { say('یه نامه دارم. نه، من ننوشتمش؛ اونی که منو فرستاده نوشته 📮') }, [])
  useEffect(() => { if (done && st === 'letter') say('خب... یه چیز دیگه هم هست 🎁') }, [done, st])

  const openEnv = () => {
    if (st !== 'env') return
    sfx.yes(); setSt('opening')
    later(() => setSt('letter'), 900)
  }
  const giftClick = () => {
    if (!gift) {
      sfx.bell(); setGift(true)
      say('برای دیدنش یه جای ساکت پیدا کن. هدفون هم بد نیست 🎧')
    } else {
      setVid(true)
    }
  }

  return (
    <Stage>
      {watched && !vid && <Confetti />}

      {st !== 'letter' ? (
        <>
          <Head n={6} title="یه نامه" />
          <div className={`env ${st === 'opening' ? 'open' : ''}`} onClick={openEnv}>
            <div className="env-body" />
            <div className="env-flap" />
            <div className="seal">🦎</div>
          </div>
          <p className="sub">{st === 'env' ? 'روش بزن' : '...'}</p>
        </>
      ) : (
        <>
          <div className="paper">
            {paras.slice(0, skip ? paras.length : idx + 1).map((p, i) => (
              <p key={i}>{skip || i < idx ? p : <Typewriter text={p} speed={24} onDone={() => setIdx(v => v + 1)} />}</p>
            ))}
          </div>
          {!done && <button className="btn ghost" onClick={() => setSkip(true)}>نمایش کامل ⏩</button>}
          {done && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
              {!watched && (
                <>
                  <Gift open={gift} onClick={giftClick} />
                  <p className="gift-hint">{gift ? 'بزن تا پخش بشه' : 'بازش کن'}</p>
                </>
              )}
              {watched && (
                <>
                  <Certificate />
                  <p className="gift-hint">📸 اگه خواستی، ازش اسکرین‌شات بگیر</p>
                  <div className="row">
                    <button className="btn ghost" onClick={() => setVid(true)}>دوباره تماشا ▶</button>
                    <button className="btn ghost" onClick={restart}>از اول ↺</button>
                  </div>
                </>
              )}
            </motion.div>
          )}
        </>
      )}

      <AnimatePresence>
        {vid && (
          <Cinema
            key="cinema"
            onClose={() => setVid(false)}
            onEnded={() => { setWatched(true); say(`تولدت مبارک ${CONFIG.name} 🤍🦎`) }}
          />
        )}
      </AnimatePresence>
    </Stage>
  )
}
