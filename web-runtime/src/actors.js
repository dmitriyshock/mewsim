'use strict'
const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
const actor = (name) => world.actors.get(name)
const catAtlas = () => (state.female ? 'cat/cat_female' : 'cat/cat_male')
class Actor {
  constructor(o, layer) {
    this.name = o.name
    this.script = o.script
    this.layer = layer
    this.id = o.name === 'cat' ? catAtlas() : o.sprite
    this.x = (+o.x + o.width / 2) / 64
    this.y = o.y / 64
    this.visible = o.hidden !== '1' && o.name !== 'adv'
    this.grab = o.grabbable === '1'
    this.prop = +o.property || 0
    this.frame = +o.frame || 0
    this.values = {}
    this.tasks = []
    this.time = 0
    this.anim = ''
    this.walk = 0.2
    this.run = 0.3
    this.jump = 0.8
  }
  getName() {
    return this.name
  }
  getTilePosX() {
    return this.x
  }
  getTilePosY() {
    return this.y
  }
  setTilePosX(x) {
    this.x = x
  }
  setTilePosY(y) {
    this.y = y
  }
  getLocalPosX() {
    return this.x * 64
  }
  getLocalPosY() {
    return this.y * 64
  }
  setLocalPosX(x) {
    this.x = x / 64
  }
  setLocalPosY(y) {
    this.y = y / 64
  }
  getHeight() {
    return frame(this.id, this.frame)?.h || 64
  }
  Buy() {
    this.setParam('buy', 1)
    this.event('onBuy')
  }
  setRotate(r) {
    this.angle = r
  }
  setParentActor(n) {
    this.parent = n
  }
  getLayer() {
    return this.layer
  }
  setLayer(v) {
    this.layer = v
  }
  setWalkSpeed(v) {
    this.walk = v
  }
  setRunSpeed(v) {
    this.run = v
  }
  setJumpSpeed(v) {
    this.jump = v
  }
  getJumpSpeed() {
    return this.jump
  }
  setMaskPress(v) {
    this.mask = v
  }
  setVisible(v) {
    this.visible = !!v
  }
  isVisible() {
    return this.visible
  }
  setHidden(v) {
    this.visible = !v
  }
  isHidden() {
    return !this.visible
  }
  setGrabbable(v) {
    this.grab = v
  }
  getProperty() {
    return this.prop
  }
  addProperty(v) {
    this.prop |= v
  }
  delProperty(v) {
    this.prop &= ~v
  }
  isMultipleObject() {
    return !!(this.prop & 16)
  }
  setParam(k, v) {
    this.values[k] = v
  }
  getParam(k) {
    return this.values[k] ?? 0
  }
  setParamDefault(k, v) {
    this.values[k] ??= v
  }
  setStrParam(k, v) {
    this.values[k] = v
  }
  getStrParam(k) {
    return this.values[k] ?? ''
  }
  setStrParamDefault(k, v) {
    this.values[k] ??= v
  }
  addDeltaParam(k, v) {
    return (this.values[k] = this.getParam(k) + v)
  }
  addDeltaParamMinMax(k, v, a, b) {
    return (this.values[k] = clamp(this.getParam(k) + v, a, b))
  }
  playAnimation(anim, count, mirror = false) {
    this.anim = anim
    this.time = 0
    this.mirror = mirror
    const a = clip(this.id, anim)
    this.duration = a ? (a.list.length * (a.speed || 83)) / 1000 : 0.5
    this.repeat = count
    if (a) this.frame = a.list[0]
  }
  currentAnimationName() {
    return this.anim
  }
  clearTasks() {
    this.tasks = []
    this.current = null
  }
  addTaskInteract(fn) {
    this.tasks.push({ fn })
  }
  addTaskPlayAnim(anim, count, mirror) {
    this.tasks.push({ anim, count, mirror })
  }
  addTaskPlayAnimWithSound(anim, count, mirror, sound) {
    this.tasks.push({ anim, count, mirror, sound })
  }
  addTaskWalkTo(x, y, run) {
    this.tasks.push({ x, y, walk: true, run })
  }
  addTaskShiftTo(x, y, anim, mirror) {
    this.tasks.push({ x, y, anim, mirror })
  }
  addTaskShiftToWithSound(x, y, anim, mirror, sound) {
    this.tasks.push({ x, y, anim, mirror, sound })
  }
  shiftTo(x, y, seconds) {
    this.clearTasks()
    this.tasks.push({ x, y, seconds })
  }
  freeFall() {
    this.freeFallTo(this.x, 15)
  }
  freeFallTo(bounce, y) {
    this.tasks.push({ x: this.x, y, seconds: 0.4, fall: true })
  }
  destroy() {
    world.actors.delete(this.name)
  }
  tick(dt) {
    if (this.grabbed) {
      this.playAnimation('grabbed', 0)
      return
    }
    for (let i = 0; !this.current && this.tasks.length && i < 24; i++) {
      const q = this.tasks.shift()
      if (q.fn) {
        call(this.name + '.interact', q.fn)
        continue
      }
      if (q.sound) play(q.sound)
      if (q.walk) {
        q.anim = q.run ? 'run' : 'walk'
        q.mirror = q.x < this.x
        q.seconds = (Math.hypot(q.x - this.x, q.y - this.y) / (q.run ? this.run : this.walk)) * 0.048
      }
      if (q.anim) this.playAnimation(q.anim, q.count, q.mirror)
      if (!q.count && q.x == null) continue
      this.current = {
        ...q,
        sx: this.x,
        sy: this.y,
        t: 0,
        length: Math.max(0.01, q.seconds ?? this.duration * (q.count || 1)),
      }
    }
    this.time += dt
    const q = this.current
    if (q) {
      q.t += dt
      const t = Math.min(1, q.t / q.length)
      if (q.x != null) {
        this.x = q.sx + t * (q.x - q.sx)
        this.y = q.sy + (q.fall ? t * t : t) * (q.y - q.sy)
      }
      if (t >= 1) {
        this.current = null
        if (q.anim && q.count) this.event('onAnimationPlayed', q.anim)
        if (!this.tasks.length) this.event('onTasksCompleted')
        if (q.fall) this.event('onFreefalled')
        if (!this.tasks.length && this.name === 'cat') this.playAnimation('none', 0)
      }
    }
    this.frame = animated(
      this.id,
      this.anim,
      this.repeat ? Math.min(this.time, this.duration * this.repeat - 0.001) : this.time,
      this.frame,
    )
  }
  connect(k, fn) {
    ;(this.events ??= {})[k] = fn
  }
  event(k, ...args) {
    return call(this.name + '.' + k, this.events?.[k] || this.api?.get(k), ...args)
  }
  point(depth = 0) {
    const parent = actor(this.parent)
    const [x, y] = parent && depth < 4 ? parent.point(depth + 1) : [0, 0]
    return [x + this.x * 64, y + this.y * 64]
  }
  draw() {
    if (!this.visible || !this.id) return
    const [x, y] = this.point()
    const f = frame(this.id, this.frame)
    if (!f) return
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.angle || 0)
    sprite(this.id, this.frame, 0, 0, 1, this.mirror)
    ctx.restore()
    this.hit = [x + (this.mirror ? -f.x - f.w : f.x), y + f.y, f.w, f.h]
  }
}
function createActor(name, sprite, frame, script, x, y) {
  const a = new Actor(
    { name, sprite, frame, script, x: x * 64, y: y * 64, width: 0 },
    world.actors.size + 1,
  )
  world.actors.set(name, a)
  return a
}
class Good {
  constructor(name) {
    this.name = name
    this.info = data.goods[name]
    this.price = data.catalog[name]
  }
  getName() {
    return this.name
  }
  getShopName() {
    return this.info?.shop
  }
  getFrame() {
    return +this.info.frame
  }
  getLocName() {
    return this.info?.loc_name
  }
  getLocDescr() {
    return this.info?.loc_desc
  }
  GetLockData() {
    const rule = this.price?.lock
    if (rule)
      return {
        GetType: () => rule.type,
        GetData: (i) => rule.values[i],
        GetDescription: () => rule.description,
      }
  }
  locked() {
    const rule = this.price?.lock
    return !!rule && (state.levels[rule.values[0].toLowerCase()] || 0) < Number(rule.values[1])
  }
  GetPrice() {
    return Number(this.price?.price)
  }
  GetCurrency() {
    return this.price?.currency === 'CRYSTAL' ? 1 : 0
  }
  GetUnlockByDay() {
    return +(this.price?.unlock_by_day || 1)
  }
  buy() {
    const shop = actor(this.getShopName())
    if (shop?.event('onTestBuy', this) === false) return false
    if (!purchase(this.name)) {
      note('Недостаточно средств или предмет ещё закрыт')
      return false
    }
    if (shop?.api?.get('onBuy')) shop.event('onBuy')
    else actor(this.name)?.setVisible(true)
    save()
    return true
  }
}
function purchase(name) {
  const item = new Good(name),
    locked = item.locked()
  const currency = locked ? 1 : item.GetCurrency(),
    price = locked ? Math.max(1, Math.floor(item.GetPrice() / 17)) : item.GetPrice()
  if (
    !Number.isFinite(price) ||
    price < 0 ||
    state.balance[currency] < price ||
    item.GetUnlockByDay() > age() + 1
  )
    return false
  state.balance[currency] -= price
  return true
}
