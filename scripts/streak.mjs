// Draws the streak card from my public contribution calendar. Runs daily from a GitHub Action.
import { Doc, THEMES, write } from './text.mjs'

const USER = 'yats0x7'
const TZ = 'Asia/Kolkata'
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${USER}?y=all`)
if (!res.ok) throw new Error(`contributions API: ${res.status}`)
const today = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date())
const days = (await res.json()).contributions
  .filter((d) => d.date <= today)
  .sort((a, b) => a.date.localeCompare(b.date))

const total = days.reduce((n, d) => n + d.count, 0)
const firstDay = days.find((d) => d.count > 0)?.date

// longest run
let best = { len: 0 }
let run = null
for (const d of days) {
  if (d.count > 0) {
    run = run ? { ...run, end: d.date, len: run.len + 1 } : { start: d.date, end: d.date, len: 1 }
    if (run.len > best.len) best = run
  } else run = null
}
// current run: alive if it reaches today or yesterday
let cur = { len: 0 }
let i = days.length - 1
if (days[i]?.count === 0) i--
if (i >= 0 && days[i].count > 0) {
  const end = days[i].date
  let start = end
  let len = 0
  while (i >= 0 && days[i].count > 0) { start = days[i].date; len++; i-- }
  cur = { start, end, len }
}

const fmt = (iso, year) => {
  const [y, m, d] = iso.split('-')
  return `${MONTH[+m - 1]} ${+d}${year ? `, ${y}` : ''}`
}
const range = (r) => {
  if (!r.len) return 'no streak yet'
  const sameYear = r.start.slice(0, 4) === r.end.slice(0, 4)
  return r.len === 1 ? fmt(r.start, true) : `${fmt(r.start, !sameYear)} - ${fmt(r.end, true)}`
}

const RAMP = {
  dark: {
    base: ['#161b22', '#2b3139', '#46505b', '#6e7781', '#9aa3ad'],
    longest: ['#161b22', '#5c4510', '#8a6714', '#c4911c', '#f2c14e'],
    current: ['#161b22', '#5e2620', '#93372c', '#d4503f', '#ff7b6b'],
  },
  light: {
    base: ['#eff2f5', '#d5dae0', '#b1b9c2', '#8a939d', '#59636e'],
    longest: ['#eff2f5', '#f5e0b0', '#e8c46e', '#c99a2e', '#9a6200'],
    current: ['#eff2f5', '#f8cfc8', '#ee9a8e', '#dc5a46', '#c4321f'],
  },
}

const W = 900
const X0 = 21
const STEP = 16.25
const CELL = 13
const GY = 168

function render(theme) {
  const t = THEMES[theme]
  const ramp = RAMP[theme]
  const doc = new Doc()

  // stats
  let stats = ''
  const stat = (x, num, unit, label, sub, color) => {
    const n = doc.text('sans', num, 46, x, 70, color, { wght: 700 })
    stats += n.svg
    if (unit) stats += doc.text('sans', unit, 22, x + n.width + 8, 70, color, { wght: 500 }).svg
    stats += doc.text('sans', label, 17, x, 100, t.ink, { wght: 550 }).svg
    stats += doc.text('mono', sub, 13.5, x, 123, t.muted, { wght: 500 }).svg
  }
  stat(24, String(cur.len), cur.len === 1 ? 'day' : 'days', 'current streak', cur.len ? `since ${fmt(cur.start)}` : 'starts with the next commit', t.jenkins)
  stat(320, String(best.len), 'days', 'longest streak', range(best), t.builds)
  stat(616, total.toLocaleString('en-US'), '', 'contributions', firstDay ? `since ${fmt(firstDay, true)}` : '', t.ink)

  // last 53 weeks, Sunday on top
  const last = days.slice(-371)
  const wd0 = new Date(last[0].date + 'T00:00:00Z').getUTCDay()
  const window = last.slice((7 - wd0) % 7)
  const cols = Math.ceil(window.length / 7)
  const inRun = (r, d) => r.len && d >= r.start && d <= r.end
  let cells = ''
  let months = ''
  let css = ''
  let lastMonth = -1
  const colX = (c) => X0 + c * STEP
  const pos = {}
  window.forEach((d, k) => {
    const c = Math.floor(k / 7)
    const r = k % 7
    const x = colX(c)
    const y = GY + r * STEP
    pos[d.date] = { c, x, y }
    const set = inRun(cur, d.date) ? ramp.current : inRun(best, d.date) ? ramp.longest : ramp.base
    cells += `<rect class="cl c${c}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${CELL}" height="${CELL}" rx="2.5" fill="${set[d.level]}"/>`
    const m = +d.date.slice(5, 7) - 1
    if (r === 0 && m !== lastMonth) {
      if (lastMonth !== -1 && c < cols - 1) months += doc.text('sans', MONTH[m], 12.5, x, GY - 10, t.muted, { wght: 450 }).svg
      lastMonth = m
    }
  })
  for (let c = 0; c < cols; c++) css += `.c${c}{animation-delay:${(0.25 + c * 0.03).toFixed(2)}s}`

  // brackets under the runs that are visible
  const gridBottom = GY + 7 * STEP + 2
  let marks = ''
  const bracket = (r, color, label, anchor) => {
    const a = pos[r.start] || pos[window[0].date]
    const b = pos[r.end]
    if (!b) return
    const x1 = a.x
    const x2 = b.x + CELL
    const y = gridBottom + 6
    marks += `<path d="M${x1} ${y} V${y + 7} H${x2} V${y}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`
    const lx = anchor === 'end' ? x2 : anchor === 'middle' ? (x1 + x2) / 2 : x1
    marks += doc.text('mono', label, 13, lx, y + 27, color, { wght: 700, anchor }).svg
  }
  if (best.len && pos[best.end]) bracket(best, t.builds, `longest, ${best.len} days`, 'middle')
  if (cur.len && !(best.start === cur.start && best.end === cur.end)) bracket(cur, t.jenkins, cur.len === 1 ? 'today' : `current, ${cur.len} days`, 'end')

  css += `.cl{animation:cin .4s ease-out both}@keyframes cin{from{opacity:0}}
.st{animation:up .6s cubic-bezier(.2,.8,.2,1) both}@keyframes up{from{opacity:0;transform:translateY(8px)}}
.mk{animation:cin .5s ease-out 2s both}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`

  const H = gridBottom + 48
  return doc.svg({
    w: W,
    h: H,
    css,
    label: `Current streak ${cur.len} days, longest streak ${best.len} days (${range(best)}), ${total} contributions`,
    body: `<g class="st">${stats}</g>${months}${cells}<g class="mk">${marks}</g>`,
  })
}

console.log({ today, total, firstDay, best, cur })
for (const th of ['dark', 'light']) write(`streak-${th}.svg`, render(th))
