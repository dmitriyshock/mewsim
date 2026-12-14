'use strict'
function atlas(bin, ext, id) {
  let i = 10
  const r = (n = 2) => {
    let x = 0
    while (n-- > 0) x = x * 256 + bin[i++]
    return x
  }
  const array = (fn) => Array.from({ length: r() }, fn)
  const rects = array(() => [r(bin[1]), r(bin[2]), r(bin[3]), r(bin[4])])
  const frames = array(() => {
    const ox = r(bin[6]),
      oy = r(bin[7])
    const parts = array(() => {
      if (bin[5] === 4) {
        const v = r(4)
        return [v >>> 22, (v >>> 18) & 15, ((v >>> 9) & 511) - ox, (v & 511) - oy]
      }
      return [r(bin[5]), r(bin[5]), r(bin[5]) - ox, r(bin[5]) - oy]
    })
    const bounds = parts.reduce(
      ([x, y, X, Y], [idx, f, u, v]) => {
        check(rects[idx], id + ' / ' + idx)
        const [, , w, h] = rects[idx]
        return [Math.min(x, u), Math.min(y, v), Math.max(X, u + w), Math.max(Y, v + h)]
      },
      [Infinity, Infinity, -Infinity, -Infinity],
    )
    const [x, y, X, Y] = bounds
    return { parts, x, y, w: X - x, h: Y - y }
  })
  const seq = array(() => array(() => r(bin[8])))
  const ex = new DataView(ext.buffer, ext.byteOffset)
  let j = 2
  const anim = {}
  for (const list of seq) {
    const n = ex.getUint32(j) * 2
    j += 4
    const name = new TextDecoder('utf-16be').decode(ext.subarray(j, j + n))
    j += n
    const speed = r(bin[9])
    anim[name] = { list, speed }
  }
  check(i === bin.length && seq.length === ex.getUint16(0), 'Атлас ' + id + ' ' + i + '/' + bin.length)
  return { frames, rects, anim }
}
const canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d')
const GUI_PATH = '@x/gui/gui'
const frame = (id, n) => data.atlases[id]?.frames[n]
const clip = (id, name) => data.atlases[id]?.anim[name]
function animated(id, name, t, def = 0) {
  const a = clip(id, name)
  return a?.list[Math.floor((t * 1000) / (a.speed || 83)) % a.list.length] ?? def
}
function sprite(id, n, x, y, scale = 1, mirror = false, color = state.color) {
  const f = frame(id, n)
  if (!f || !data.images[id]) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(mirror ? -scale : scale, scale)
  for (const [idx, flags, u, v] of f.parts) {
    const [sx, sy, w, h] = data.atlases[id].rects[idx]
    if (!w || !h) continue
    if (flags) {
      ctx.save()
      ctx.translate(u + w / 2, v + h / 2)
      ctx.scale(flags & 2 ? -1 : 1, flags & 1 ? -1 : 1)
      ctx.drawImage(texture(id, color), sx, sy, w, h, -w / 2, -h / 2, w, h)
      ctx.restore()
    } else ctx.drawImage(texture(id, color), sx, sy, w, h, u, v, w, h)
  }
  ctx.restore()
}
function background(name) {
  const map = data.maps[name],
    img = data.images['locations/' + name + '/map/tileset_padding']
  const c = document.createElement('canvas')
  c.width = map.width * 64
  c.height = map.height * 64
  const g = c.getContext('2d'),
    cols = img.width / 64
  for (const layer of map.layers) {
    const key = layer.name.replace(/_\d+$/, '')
    if (layer.name === 'passability' || layer.name !== key + '_' + (state.skins[key] || 1)) continue
    layer.tiles.forEach((gid, i) => {
      if (!gid) return
      const tile = (gid & 0x1fffffff) - 1
      g.save()
      g.translate((i % map.width) * 64 + 32, Math.floor(i / map.width) * 64 + 32)
      g.scale(gid & 0x80000000 ? -1 : 1, gid & 0x40000000 ? -1 : 1)
      if (gid & 0x20000000) g.transform(0, 1, 1, 0, 0, 0)
      g.drawImage(img, (tile % cols) * 64, Math.floor(tile / cols) * 64, 64, 64, -32, -32, 64, 64)
      g.restore()
    })
  }
  return c
}
// Equivalent of the two-channel palette + shaded body mask in gui.itx.
// Read the actual swatches from the selected APK, including the preview.
const tintCache = new Map()
function swatch(index, x, y) {
  const c = document.createElement('canvas')
  c.width = c.height = 1
  const g = c.getContext('2d')
  g.drawImage(data.images['cat/cat_' + index], -x, -y)
  return [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)]
}
function texture(id, index) {
  const custom = typeof index === 'object' ? index : state.coat
  if (id === 'cat/cat_male' && !custom) return data.images['cat/cat_' + index] || data.images[id]
  if (id !== 'cat/cat_male' && id !== 'cat/cat_female' && id !== '@x/gui/cat') return data.images[id]
  const key = id + JSON.stringify(custom || index)
  if (tintCache.has(key)) return tintCache.get(key)
  const src = data.images[id],
    mask = data.images[id.startsWith('@') ? '@x/gui/cat_mask' : 'cat/cat_mask']
  const c = document.createElement('canvas')
  c.width = src.width
  c.height = src.height
  const g = c.getContext('2d', { willReadFrequently: true })
  const body = custom?.body || swatch(Number.isInteger(index) ? index : state.color, 61, 2)
  const stripe = custom?.stripe || swatch(Number.isInteger(index) ? index : state.color, 836, 1)
  const get = (img) => {
    g.clearRect(0, 0, c.width, c.height)
    g.drawImage(img, 0, 0)
    return g.getImageData(0, 0, c.width, c.height)
  }
  const image = get(src),
    pixels = image.data,
    m = get(mask).data
  for (let i = 0; i < m.length; i += 4) {
    const alpha = m[i + 3] / 255
    if (!alpha) continue
    for (let j = 0; j < 3; j++) {
      const dye = ((m[i] * 0.75 + m[i + 2]) * body[j] + m[i + 1] * stripe[j]) / 255
      pixels[i + j] = pixels[i + j] * (1 - alpha) + dye * alpha
    }
  }
  g.putImageData(image, 0, 0)
  if (tintCache.size > 20) tintCache.clear()
  tintCache.set(key, c)
  return c
}
