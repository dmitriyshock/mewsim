'use strict'
const tr = (t) => data.texts[t] ?? String(t ?? '')
function panel(x, y, w, h, fill = '#fff0c7') {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, Math.min(32, w / 2, h / 2))
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = 6
  ctx.strokeStyle = '#814523'
  ctx.stroke()
}
function caption(value, x, y, w, h, size = 42, align = 1, vertical = 1, color = '#512e24') {
  if (!value || w <= 0 || h <= 0) return
  ctx.save()
  let lines
  do {
    ctx.font = size + 'px Mew,sans-serif'
    lines = []
    for (const para of String(value).split('\n')) {
      let line = ''
      for (const word of para.split(/\s+/)) {
        const next = line ? line + ' ' + word : word
        if (line && ctx.measureText(next).width > w) {
          lines.push(line)
          line = word
        } else line = next
      }
      lines.push(line)
    }
    if (lines.length * size * 1.12 <= h || size <= 16) break
    size -= 2
  } while (true)
  ctx.fillStyle = color
  ctx.textBaseline = 'middle'
  ctx.textAlign = ['left', 'center', 'right'][align]
  lines.forEach((s, i) =>
    ctx.fillText(
      s,
      x + (w * align) / 2,
      y + ((h - lines.length * size * 1.12) * vertical) / 2 + (i + 0.5) * size * 1.12,
      w,
    ),
  )
  ctx.restore()
}
class Widget {
  constructor(type, id, n, w, h) {
    this.type = type
    this.id = id
    this.n = n
    this.children = []
    this.events = {}
    this.visible = true
    this.alpha = 1
    this.x = this.y = 0
    this.scaleX = this.scaleY = 1
    this.items = []
    this.idx = 0
    const f = frame(id, n)
    this.w = w ?? f?.w ?? 0
    this.h = h ?? f?.h ?? 0
  }
  addChild(c) {
    c.parent = this
    this.children.push(c)
  }
  setNameID(n) {
    this.name = n
  }
  getSizeX() {
    return this.w
  }
  getSizeY() {
    return this.h
  }
  setSize(w, h) {
    this.w = w
    this.h = h
  }
  setPosX(x) {
    this.x = x
  }
  setPosY(y) {
    this.y = y
  }
  getPosX() {
    return this.x + (this.parent?.getPosX() || 0)
  }
  getPosY() {
    return this.y + (this.parent?.getPosY() || 0)
  }
  getLocalPosX() {
    return this.x
  }
  getLocalPosY() {
    return this.y
  }
  setLocalPosX(x) {
    this.x = x
  }
  setLocalPosY(y) {
    this.y = y
  }
  setRotate(r) {
    this.angle = r
  }
  setScaleX(x) {
    this.scaleX = x
  }
  setScaleY(y) {
    this.scaleY = y
  }
  setVisible(b) {
    this.visible = b
  }
  isVisible() {
    return this.visible
  }
  setAlpha(v) {
    this.alpha = clamp(v, 0, 1)
  }
  getAlpha() {
    return this.alpha
  }
  getLocalAlpha() {
    return this.alpha
  }
  setText(t) {
    this.text = tr(t)
  }
  setUtf8Text(t) {
    this.text = t
  }
  getUtf8Text() {
    return this.text
  }
  setMaxSymbol(n) {
    this.limit = n
  }
  setMinSymbol(n) {
    this.min = n
  }
  setStartText(t) {
    this.placeholder = tr(t)
  }
  setPrintf1i(k, i) {
    this.text = tr(k).replace(/%[0-9]*[di]/, String(Math.floor(i)))
  }
  setPrintf1s(k, s) {
    this.text = tr(k).replace('%s', tr(s))
  }
  setAlignHor(a) {
    this.align = a
  }
  setAlignVer(a) {
    this.vertical = a
  }
  setFontSize(n) {
    this.font = n * 4.5
  }
  setClipRect(x, y, w, h) {
    this.percent = h - y
  }
  setPercent(n) {
    this.percent = n
  }
  getPercent() {
    return this.percent || 0
  }
  setMaskPress(v) {
    this.mask = v
  }
  setScaleTapRect(v) {
    this.tap = v
  }
  setRect(x, y, w, h) {
    this.rect = [x, y, w, h]
    this.setSize(w, h)
  }
  SetSpacing(v) {
    this.spacing = v
  }
  SetClipSize(x, y, w, h) {
    this.clip = [x, y, w, h]
  }
  SetFullScreenIntersect() {}
  AddItem(w) {
    this.addChild(w)
  }
  AttachVerticalScroll(bar) {
    bar.list = this
  }
  getPtrSlider() {
    return this.slider
  }
  setMinMaxPos(a, b) {
    this.range = [a, b]
  }
  setVerScroll(bar) {
    bar.list = this
  }
  SetColor(v) {
    this.rgb = v
    call('palette', this.events.OnChange, v)
  }
  GetRandomColor() {
    return [0, 1, 2].map(() => Math.floor(Math.random() * 256))
  }
  SetBrightness(v) {
    this.level = v
    const c = new CatColor(this.rgb || [255, 255, 255])
    c.SetColor(c.rgb, v)
    call('brightness', this.events.OnChange, c.GetBlendColor())
  }
  GetBrightness() {
    return this.level ?? 0.5
  }
  GetBaseColor() {
    return this.rgb
  }
  SetBaseColor(c) {
    this.rgb = c
    this.SetBrightness(this.GetBrightness())
  }
  SetNormalizeColor(c) {
    this.rgb = c
  }
  SetScroll(s) {
    s.palette = this
    s.w = this.w
    s.h = this.h
  }
  setDelta(x, y) {
    this.dx = x
    this.dy = y
  }
  setBoundingObject(c) {
    this.bound = c
    this.addChild(c)
  }
  addFlag(f) {
    this.flags |= f
  }
  getMaterial() {
    return this
  }
  setShader() {}
  setTexture() {}
  setShaderUniformVec3(k, v) {
    this[k] = v
  }
  connect(k, fn) {
    this.events[k] = fn
  }
  move(x, y, ms, delay) {
    this.motion = { x, y, sx: this.x, sy: this.y, d: ms / 1000, t: -(delay || 0) / 1000 }
  }
  isMove() {
    return !!this.motion
  }
  findChildByNameID(n) {
    if (n === this.name) return this
    for (const c of this.children) {
      const found = c.findChildByNameID(n)
      if (found) return found
    }
  }
  playAnimation(name) {
    this.anim = name
    this.n = animated(this.id, name, 0, -1)
    const f = frame(this.id, this.n)
    if (f) this.setSize(f.w, f.h)
  }
  playAnim(...args) {
    this.playAnimation(...args)
  }
  update() {
    if (this.bound) this.setSize(this.bound.w, this.bound.h)
  }
  addGood(name) {
    this.items.push(new Good(name))
  }
  clearGoods() {
    this.items = []
    this.idx = 0
  }
  getCurrentGood() {
    return this.items[this.idx]
  }
  selectItem(name) {
    this.idx = Math.max(
      0,
      this.items.findIndex((g) => g.name === name),
    )
  }
  prevGood() {
    this.idx = Math.max(0, this.idx - 1)
  }
  nextGood() {
    this.idx = Math.min(this.items.length - 1, this.idx + 1)
  }
  isVisibleLeftArrow() {
    return this.idx > 0
  }
  isVisibleRightArrow() {
    return this.idx < this.items.length - 1
  }
  tick(dt) {
    if (this.slider && this.range) {
      const [a, b] = this.range
      this.slider[this.horizontal ? 'x' : 'y'] = a + (b - a) * this.getPercent()
    }
    if (this.motion) {
      const m = this.motion
      const f = clamp((m.t += dt) / m.d, 0, 1)
      this.x = m.sx + f * (m.x - m.sx)
      this.y = m.sy + f * (m.y - m.sy)
      if (f === 1) {
        this.motion = null
        call('OnStopMove', this.events.OnStopMove)
      }
    }
    if (this.events.OnUpdateAlwais)
      call('Update ' + (this.name || this.n), this.events.OnUpdateAlwais, dt)
    if (this.events.OnProcess) call('OnProcess ' + (this.name || this.n), this.events.OnProcess, dt)
    if (this.anim) this.n = animated(this.id, this.anim, world.time, -1)
    if (this.type === 'shop') {
      const g = this.getCurrentGood()
      if (g) {
        this.findChildByNameID('caption')?.setText(g.getLocName())
        world.gui.getGuiByNameID('descriptoin')?.setText(g.getLocDescr())
      }
    }
    for (const c of this.children) c.tick(dt)
  }
  draw(x = 0, y = 0) {
    if (
      !this.visible ||
      this.alpha <= 0 ||
      this.n === 142 ||
      this.n === 162 ||
      (this.parent?.name === 'initPurse' && this.n === 37)
    )
      return
    x += this.x
    y += this.y
    const f = frame(this.id, this.n),
      w = this.w || f?.w || 0,
      h = this.h || f?.h || 0
    const left = x + (f?.x ?? 0),
      top = y + (f?.y ?? 0)
    this.box = this.palette ? [x - w / 2, y - h / 2, w, h] : [left, top, w, h]
    ctx.save()
    ctx.globalAlpha *= this.alpha
    if (this.type === 'list') {
      ctx.beginPath()
      ctx.rect(...this.clip)
      ctx.clip()
      let start = 0
      for (const c of this.children) {
        c.y = start - (this.offset || 0)
        start += (c.bound?.h || c.h) + this.spacing
      }
      this.overflow = Math.max(0, start - this.clip[3])
    }
    if (this.type === 'swatch' && this.rgb) {
      ctx.fillStyle = 'rgb(' + this.rgb.join(',') + ')'
      ctx.fillRect(x, y, w, h)
    }
    if (this.ramp) {
      const grad = ctx.createLinearGradient(x, y, x + w, y)
      this.ramp.forEach((c, i) => grad.addColorStop(i / (this.ramp.length - 1), c))
      ctx.fillStyle = grad
      ctx.fillRect(x, y, w, h)
    }
    if (this.type === 'window') panel(x, y, w, h)
    if (this.type === 'expand') {
      const a = this.bound
      if (a && a.h >= 25) {
        x -= (a.w * this.ax) / 2 || 0
        y -= (a.h * this.ay) / 2 || 0
      }
      if (a?.h < 25) panel(x - a.w - 40, y - 20, a.w + 88, 80)
      else if (a?.w && a?.h) panel(x + (a.x || 0) - 12, y + (a.y || 0) - 10, a.w + 24, a.h + 20)
    } else if (this.type === 'shop') {
      const g = this.getCurrentGood()?.info
      if (g) sprite(g.sprite, +g.frame, x, y)
    } else if (f) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(this.angle || 0)
      ctx.scale(this.scaleX, this.scaleY)
      if (this.type === 'bar' && this.percent != null) {
        ctx.beginPath()
        ctx.rect(f.x, f.y + f.h * (1 - this.percent), w, h * this.percent)
        ctx.clip()
      }
      sprite(
        this.id,
        this.n,
        0,
        0,
        1,
        false,
        Array.isArray(this.body_color)
          ? { body: this.body_color, stripe: this.strip_color }
          : this.body_color,
      )
      ctx.restore()
    }
    if (this.text || this.placeholder)
      caption(
        this.text || this.placeholder,
        left,
        top,
        w,
        h,
        this.font || 42,
        this.align ?? (f ? 1 : 0),
        this.vertical ?? (f ? 1 : 0),
      )
    if (
      this.slider ||
      this.type === 'check' ||
      this.events.OnClick ||
      this.events.OnPressed ||
      this.limit
    )
      world.gui.targets.push(this)
    for (const c of this.children) c.draw(x, y)
    ctx.restore()
  }
  click(x) {
    if (this.n === 97) return offline()
    if (this.slider && this.horizontal) {
      this.percent = clamp((x - this.getPosX() - this.range[0]) / (this.range[1] - this.range[0]), 0, 1)
      if (this.palette?.type === 'hue') {
        const u = this.percent * 6
        this.palette.SetColor([0, 4, 2].map((k) => 255 * clamp(Math.abs(((u + k) % 6) - 3) - 1, 0, 1)))
      } else this.palette?.SetBrightness(this.percent)
      return
    }
    if (this.type === 'check') {
      this.checked = !this.checked
      this.children[0].visible = this.checked
      call('check', this.events[this.checked ? 'on_check' : 'on_uncheck'])
      return
    }

    if (this.limit) {
      const v = prompt('Имя котёнка', this.text)
      if (v) this.text = v.trim().slice(0, this.limit)
    } else call('click ' + (this.name || this.n), this.events.OnClick || this.events.OnPressed)
  }
}
class GUIBridge {
  constructor() {
    this.layouts = [this.createWinFullscreen()]
    this.targets = []
  }
  getBaseLayout() {
    return this.layouts[0]
  }
  getCurrentLayout() {
    return this.layouts.at(-1)
  }
  getGuiByNameID(n) {
    for (const c of [...this.layouts].reverse()) {
      const found = c.findChildByNameID(n)
      if (found) return found
    }
  }
  createWinFullscreen() {
    return new Widget('full', null, 0, W, H)
  }
  createWindow(w, h) {
    return new Widget('window', null, 0, Math.min(W - 130, w * 150), Math.min(H - 120, h * 135))
  }
  createTextBox(w, h) {
    return new Widget('text', null, 0, w, h)
  }
  createGuiElement() {
    return new Widget('group')
  }
  createButton(n) {
    return new Widget('button', GUI_PATH, n)
  }
  createButtonFromPath(path, n) {
    return new Widget('button', path, n)
  }
  createImage(path, n) {
    return new Widget('image', path, n)
  }
  createExpandingImage(path, n, scale, ax, ay) {
    const w = new Widget('expand', path, n)
    w.ax = ax
    w.ay = ay
    return w
  }
  createProgressBar(path, n) {
    return new Widget('bar', path, n)
  }
  createPickColor(w, h) {
    const q = new Widget('shade', null, 0, w, h)
    q.ramp = ['black', 'grey', 'white']
    return q
  }
  createColorPalette(w, h) {
    const q = new Widget('hue', null, 0, w, h)
    q.ramp = ['red', 'yellow', 'lime', 'cyan', 'blue', 'magenta', 'red']
    return q
  }
  createColorBox(w, h) {
    return new Widget('swatch', null, 0, w, h)
  }
  createListBox() {
    return new Widget('list')
  }
  CastGuiToTextBox(t) {
    return t
  }
  createCheckBox(path, n, p, m, b) {
    const w = new Widget('check', path, n)
    w.checked = b
    w.addChild(this.createImage(p, m))
    w.children[0].visible = b
    return w
  }
  createScroll(horizontal, path, n, p, m) {
    const w = new Widget('scroll', path, n)
    w.slider = this.createImage(p, m)
    w.horizontal = horizontal
    w.addChild(w.slider)
    return w
  }
  createShop() {
    return new Widget('shop')
  }
  addLayout(w) {
    this.layouts.push(w)
  }
  delLayout(w) {
    if (w && w !== this.layouts[0] && this.layouts.includes(w)) {
      this.layouts = this.layouts.filter((c) => c !== w)
      call('destroy', w.events.OnDestroy)
    }
  }
  delElement(w) {
    if (w?.parent) w.parent.children = w.parent.children.filter((c) => c !== w)
  }
  delTopLayout() {
    this.delLayout(this.getCurrentLayout())
  }
  isOpenWindow() {
    return this.layouts.length > 1
  }
  setTopLayer(w) {
    this.delLayout(w)
    this.addLayout(w)
  }
  draw() {
    this.targets = []
    for (const [i, l] of this.layouts.entries()) {
      if (i) {
        ctx.fillStyle = l.type === 'full' ? '#fff1cbe8' : '#25121769'
        ctx.fillRect(0, 0, W, H)
        this.targets = []
      }
      l.draw()
    }
  }
}
