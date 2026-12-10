// Renders the git graph at the top of the README, in dark and light.
import { Doc, THEMES, write } from './text.mjs'

// Newest first, like git log. Each hash is the real merge or first commit behind the event.
const EVENTS = [
  { lane: 'jenkins', date: 'Dec 2026', sha: 'db49b05', subject: 'Maintainer of the Contributor Spotlight', body: 'latest merge: updatecli to dasel v3 across the infra repos', tag: 'tag: maintainer', head: 'HEAD -> jenkins' },
  { lane: 'builds', date: 'Nov 2026', sha: '11ef527', subject: 'Office Hours wins Caffeine Code', body: 'EdTech track, an AI teacher on a video call', tag: 'tag: winner' },
  { lane: 'main', date: 'Nov 2026', sha: '58d17fc', subject: 'Won Mergetober 2026', body: 'cognee-community#300, Azure DevOps Boards connector', tag: 'tag: winner' },
  { lane: 'jenkins', date: 'Sep 2026', sha: '59a6047', subject: 'Started the Contributor Spotlight revamp', body: 'contributor-spotlight#715, the first of 12 revamp PRs' },
  { lane: 'main', date: 'Sep 2026', sha: 'f4982c7', subject: 'First fix merged in Grafana k6', body: 'k6#6402, a missing space in the --no-usage-report help' },
  { lane: 'main', date: 'Sep 2026', sha: '674a5cb', subject: 'First fix merged in Kubeflow', body: 'mcp-server#238, OTLP exporter timeout in seconds' },
  { lane: 'builds', date: 'Aug 2026', sha: 'ce14978', subject: 'Started Job Hunt', body: 'every YC company that is hiring, refreshed weekly' },
  { lane: 'jenkins', date: 'Feb 2026', sha: 'ea0408f', subject: 'First Jenkins PR merged', body: 'contributor-spotlight#481, Twitter icon to the X logo' },
  { lane: 'builds', date: 'Dec 2025', sha: '87a149e', subject: 'Started Dineo', body: 'QR ordering for restaurants, built solo' },
  { lane: 'main', date: 'Oct 2025', sha: '501ba61', subject: 'Bored of DSA, opened my first PR', body: 'Hacktoberfest 2025' },
]

const W = 900
const TOP = 132
const STEP = 72
const X = { main: 40, jenkins: 78, builds: 116 }
const COL_DATE = 158
const COL_TEXT = 262
const RIGHT = 878

function render(theme) {
  const t = THEMES[theme]
  const doc = new Doc()
  const n = EVENTS.length
  const nodeY = (i) => TOP + i * STEP
  const H = nodeY(n - 1) + 52
  // replay oldest to newest
  const at = (i) => +((n - 1 - i) * 0.42 + 0.35).toFixed(2)
  const first = {}
  EVENTS.forEach((e, i) => { first[e.lane] = i })
  const forkFrom = { builds: first.main, jenkins: first.main }

  let lanes = ''
  const seg = (d, color, delay, w = 3) =>
    `<path d="${d}" pathLength="1" class="s" style="animation-delay:${delay}s" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`
  for (const ln of ['main', 'builds', 'jenkins']) {
    const s = first[ln]
    if (forkFrom[ln] !== undefined) {
      const y0 = nodeY(forkFrom[ln])
      const y1 = nodeY(s)
      const m = (y0 + y1) / 2
      lanes += seg(`M${X.main} ${y0} C${X.main} ${m} ${X[ln]} ${m} ${X[ln]} ${y1}`, t[ln], (at(s) - 0.32).toFixed(2))
    }
    // jenkins ends at HEAD; main and builds keep going past the top
    const last = ln === 'jenkins' ? 0 : -1
    for (let i = s; i > last; i--) {
      const y1 = i - 1 >= 0 ? nodeY(i - 1) : TOP - 46
      const next = Math.max(i - 1, 0)
      lanes += seg(`M${X[ln]} ${nodeY(i)} L${X[ln]} ${y1}`, t[ln], (at(next) - 0.32).toFixed(2))
    }
  }

  let rows = ''
  EVENTS.forEach((e, i) => {
    const y = nodeY(i)
    const c = t[e.lane]
    const big = !!e.tag
    const d = at(i)
    let node = ''
    if (e.head) node += `<circle class="pulse" style="animation-delay:${(d + 0.5).toFixed(2)}s" cx="${X[e.lane]}" cy="${y}" r="11" fill="none" stroke="${c}" stroke-width="2"/>`
    node += big
      ? `<circle cx="${X[e.lane]}" cy="${y}" r="10" fill="${c}" stroke="${t.bg}" stroke-width="3"/>`
      : `<circle cx="${X[e.lane]}" cy="${y}" r="7" fill="${t.bg}" stroke="${c}" stroke-width="3"/>`

    const l1 = y + 6
    const l2 = y + 30
    let text = ''
    text += doc.text('mono', e.date, 14, COL_DATE, l1, t.muted, { wght: 500 }).svg
    text += doc.text('mono', e.sha, 14, COL_DATE, l2, c === t.ink ? t.muted : c, { wght: 700 }).svg
    text += doc.text('sans', e.subject, 22, COL_TEXT, l1, t.ink, { wght: big ? 650 : 450 }).svg
    text += doc.text('sans', e.body, 15.5, COL_TEXT, l2, t.muted, { wght: 450 }).svg
    let tags = ''
    if (e.tag) tags += doc.text('mono', e.tag, 14, RIGHT, l1, c, { wght: 700, anchor: 'end' }).svg
    if (e.head) tags += doc.text('mono', e.head, 14, RIGHT, l2, c, { wght: 700, anchor: 'end' }).svg

    if (big) rows += `<rect class="tg" style="animation-delay:${(d + 0.1).toFixed(2)}s" x="${COL_DATE - 18}" y="${y - 24}" width="${RIGHT - COL_DATE + 30}" height="64" rx="10" fill="${c}" fill-opacity="${theme === 'dark' ? 0.1 : 0.07}"/>`
    rows += `<g class="n" style="animation-delay:${d}s">${node}</g>`
    rows += `<g class="r" style="animation-delay:${(d + 0.06).toFixed(2)}s">${text}</g>`
    if (tags) rows += `<g class="tg" style="animation-delay:${(d + 0.3).toFixed(2)}s">${tags}</g>`
  })

  let head = doc.text('mono', '$ git log --graph yats0x7', 16, 24, 50, t.muted, { wght: 500 }).svg
  let lx = RIGHT
  for (const ln of ['builds', 'jenkins', 'main']) {
    const lab = doc.text('sans', ln, 15, lx, 50, t.muted, { wght: 450, anchor: 'end' })
    head += lab.svg
    lx -= lab.width + 10
    head += `<path d="M${lx - 16} 45 H${lx}" stroke="${t[ln]}" stroke-width="3" stroke-linecap="round"/>`
    lx -= 16 + 22
  }

  const css = `
.s{stroke-dasharray:1;animation:draw .36s linear both}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.n circle{transform-box:fill-box;transform-origin:center}
.n{animation:fade .01s linear both}.n circle:not(.pulse){animation:pop .45s cubic-bezier(.3,1.6,.5,1) both;animation-delay:inherit}
@keyframes pop{from{transform:scale(0)}}
.r{animation:rin .55s cubic-bezier(.2,.8,.2,1) both}
@keyframes rin{from{opacity:0;transform:translateX(-14px)}}
.tg{animation:fade .5s ease-out both}
@keyframes fade{from{opacity:0}}
.pulse{opacity:0;animation:pulse 1.4s ease-out 2 both}
@keyframes pulse{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(2.2)}}
.hd{animation:fade .6s ease-out both}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.pulse{opacity:0}}`

  return doc.svg({ w: W, h: H, css, label: 'Git graph of my last year, from a first pull request in October 2025 to maintainer of the Jenkins Contributor Spotlight in December 2026', body: `<g class="hd">${head}</g>${lanes}${rows}` })
}

for (const th of ['dark', 'light']) write(`git-graph-${th}.svg`, render(th))
