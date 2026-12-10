// Shapes text with HarfBuzz and writes it as glyph outlines, so the SVGs look the same on every machine.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const hb = await require('harfbuzzjs')
const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), 'fonts')
const FILES = { mono: 'JetBrainsMono[wght].ttf', sans: 'SchibstedGrotesk[wght].ttf' }
const fonts = {}

function font(key, wght) {
  const k = `${key}${wght}`
  if (fonts[k]) return fonts[k]
  const face = hb.createFace(hb.createBlob(fs.readFileSync(path.join(DIR, FILES[key]))), 0)
  const f = hb.createFont(face)
  f.setVariations({ wght })
  return (fonts[k] = { f, upem: face.upem, id: k })
}

export class Doc {
  constructor() {
    this.defs = new Map()
  }

  text(key, str, size, x, y, fill, o = {}) {
    const fo = font(key, o.wght || 400)
    const buf = hb.createBuffer()
    buf.addText(str)
    buf.guessSegmentProperties()
    hb.shape(fo.f, buf)
    const glyphs = buf.json()
    buf.destroy()
    const s = size / fo.upem
    const width = glyphs.reduce((w, g) => w + g.ax, 0) * s
    const x0 = o.anchor === 'end' ? x - width : o.anchor === 'middle' ? x - width / 2 : x
    let pen = 0
    let uses = ''
    for (const g of glyphs) {
      const id = `${fo.id}-${g.g}`
      if (!this.defs.has(id)) {
        const d = fo.f.glyphToPath(g.g)
        this.defs.set(id, d ? `<path id="${id}" d="${d.replace(/-?\d+\.\d+/g, (v) => String(Math.round(+v)))}"/>` : '')
      }
      if (this.defs.get(id)) uses += `<use href="#${id}" x="${pen + g.dx}"/>`
      pen += g.ax
    }
    const cls = o.cls ? ` class="${o.cls}"` : ''
    return { width, svg: `<g${cls} fill="${fill}" transform="translate(${x0.toFixed(1)} ${y}) scale(${s.toFixed(5)} ${(-s).toFixed(5)})">${uses}</g>` }
  }

  svg({ w, h, label, css, body }) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}"><style>${css}</style><defs>${[...this.defs.values()].join('')}</defs>${body}</svg>\n`
  }
}

export const THEMES = {
  dark: { bg: '#0d1117', ink: '#e6edf3', muted: '#9198a1', main: '#e6edf3', jenkins: '#ff7b6b', builds: '#f2c14e' },
  light: { bg: '#ffffff', ink: '#1f2328', muted: '#59636e', main: '#1f2328', jenkins: '#c4321f', builds: '#9a6200' },
}

export const ASSETS = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'assets')

export function write(name, svg) {
  fs.mkdirSync(ASSETS, { recursive: true })
  fs.writeFileSync(path.join(ASSETS, name), svg)
  console.log(name, (svg.length / 1024).toFixed(1) + ' KB')
}
