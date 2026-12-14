'use strict'
const $ = (q) => document.querySelector(q)
const progress = (message, kind = '') => {
  const status = $('#status')
  status.textContent = message
  status.dataset.state = kind
}
const apkControls = ['#choose', '#pick', '#remember', '#again', '#forget']
function lockImport(locked) {
  for (const selector of apkControls) $(selector).disabled = locked
  $('.actions').setAttribute('aria-busy', String(locked))
}
const KEY = 'mew141/port-1'
let data,
  world,
  state,
  W,
  H = 960,
  last,
  drag,
  notice,
  music,
  sceneRequest,
  paused = false
let faults = [],
  seen = new Set()
function note(t) {
  $('#note').hidden = false
  $('#note').textContent = t
  clearTimeout(notice)
  notice = setTimeout(() => ($('#note').hidden = true), 3200)
}
function report(k, e) {
  const msg = k + ' ' + String(e)
  if (seen.has(msg)) return
  seen.add(msg)
  faults.push(msg)
  console.error(msg)
}
function call(k, fn, ...args) {
  if (!fn) return
  try {
    return fn.apply(args[0], args.slice(1))
  } catch (e) {
    report(k, e)
  }
}
const age = () => Math.max(0, Math.floor((Date.now() - state.birth) / 86400000))
function play(path, loop = false) {
  if (!data.sounds[path]) return
  const audio = new Audio(data.sounds[path])
  if (loop) {
    music?.pause()
    music = audio
    audio.loop = true
  }
  audio.volume = loop ? state.music : state.sound
  if (audio.volume) audio.play().catch(() => {})
}
function defaults() {
  return {
    birth: Date.now(),
    name: data.texts.descr_cat_name,
    tutorial: 0,
    property: 0,
    achievements: 0,
    balance: [+data.catalog.tutorial_food_balance.price, 0],
    levels: {},
    female: false,
    color: 0,
    skins: {},
    scenes: {},
    time: 0,
    sound: 0.6,
    music: 0.25,
  }
}
// Only the first hide event sets the clock. A background timer or a later
// pagehide must not replace it with a more recent timestamp.
let away = false
let catchingUp = false
function save() {
  if (!world || !state || away || catchingUp) return
  state.savedAt = Date.now()
  if (world.map) {
    const scene = {}
    for (const o of world.map.objects) {
      const a = actor(o.name)
      if (a) scene[o.name] = { values: a.values, visible: a.visible, x: a.x, y: a.y }
    }
    state.scenes[world.name] = scene
    state.cat = scene.cat.values
    state.scene = world.name
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    note('Браузер запретил сохранение')
  }
}
// The two native RefreshOfflineTime callers use different single-precision
// time slices. Lua makes decisions at each boundary, including the remainder.
function* offlineSteps(ms, cold, flags) {
  if (!Number.isSafeInteger(ms) || ms <= 0 || flags & 512) return
  const limit = cold ? 300 : 60
  let left = Math.fround(Math.fround(ms) / 1000)
  while (left > 0) {
    yield Math.min(left, limit)
    const next = Math.fround(left - limit)
    left = next < left ? next : left - limit
  }
}
async function refreshOffline(cold) {
  if (!world || catchingUp) return
  const since = state.savedAt
  catchingUp = true
  try {
    if (world.map && Number.isSafeInteger(since) && since >= state.birth) {
      const actors = [...world.actors.values()]
      const handlers = actors.filter((a) => a.api?.get('onUpdateOffLine') || a.events?.onUpdateOffLine)
      let deadline = performance.now() + 35
      for (const dt of offlineSteps(Date.now() - since, cold, state.property)) {
        for (const a of handlers) a.event('onUpdateOffLine', dt)
        if (performance.now() > deadline) {
          await new Promise((resolve) => setTimeout(resolve, 0))
          deadline = performance.now() + 35
        }
      }
      if (!cold) for (const a of actors) a.event('onResume')
    }
  } finally {
    catchingUp = false
    last = performance.now()
    save()
  }
}
function hideGame() {
  if (!world || away) return
  save()
  away = true
  music?.pause()
}
async function showGame() {
  if (!world || !away || document.hidden) return
  away = false
  await refreshOffline(false)
  if (!away) sound.Resume()
}
class CatColor {
  constructor(value) {
    this.rgb = value
    this.level = 0.5
  }
  SetColor(v, t) {
    this.rgb = v
    this.level = t
  }
  GetBlendColor() {
    return this.rgb.map((c) => clamp(c + (this.level - 0.5) * 380, 0, 255))
  }
  GetRGB() {
    return this.rgb
  }
  GetBrightness() {
    return this.level
  }
}
const settings = {
  getBodyColor: () => new CatColor(state.coat?.body || swatch(state.color, 61, 2)),
  getStripColor: () => new CatColor(state.coat?.stripe || swatch(state.color, 836, 1)),
  getAge: age,
  getTimeInComa: () => 0,
  getGameTime: () => state.time,
  getCatNameUtf8: () => state.name,
  setCatNameUtf8: (n) => (state.name = n),
  isValidName: () => state.name.trim().length >= 3,
  getProperty: () => state.property,
  addProperty: (n) => (state.property |= n),
  delProperty: (n) => (state.property &= ~n),
  getTutorial: () => state.tutorial,
  addStepTutorial: (n) => {
    if (n === 512 && !(state.tutorial & 512))
      state.balance[0] += +data.catalog.tutorial_interier_balance.price
    state.tutorial |= n
  },
  getAchievements: () => state.achievements,
  addAchievements: (n) => (state.achievements |= n),
  isCatComa: () => !!state.coma,
  setCatComa: (n) => (state.coma = n),
  getSaleItem: () => '',
  getDiscountObject: () => undefined,
  getContinuouslyDays: () => 1,
  isPayUser: () => false,
  isTakeMoneyForCurrentDay: () => true,
  getStrLang: () => 'ru',
  getStdBodyColor: (n) => ({ GetBlendColor: () => n }),
  getStdStripColor: (n) => ({ GetBlendColor: () => n }),
  setStdColor: (n) => (state.color = n),
  getMusicVolume: () => state.music,
  getSoundVolume: () => state.sound,
  setMusicVolume: (v) => {
    state.music = v
    if (music) music.volume = v
  },
  setSoundVolume: (v) => (state.sound = v),
}
const offline = () => note('Сетевые функции в локальной версии отключены')
const silent = () => {}
const sound = {
  playSound: (path) => play(path),
  playMusic: (path) => play(path, true),
  Pause: () => music?.pause(),
  Resume: () => music?.play().catch(() => {}),
}
const purse = {
  getBalance: (c) => state.balance[c],
  BuyPriceObject: (n) => {
    const g = new Good(n)
    if (g.price && /^(reward_washer|tutorial_)/.test(n))
      state.balance[g.GetCurrency()] += Math.abs(g.GetPrice())
  },
}
const bridge = {
  getCurrentScene: () => world,
  getCurrentSceneLocation: () => world,
  Game: () => bridge,
  getSceneMemory: () => world.game,
  getCurrentSceneBejeweled: () => world.game,
  getSceneFlappyCat: () => world.game,
  getSettings: () => settings,
  GetSettings: () => settings,
  getPropertyGameObject: (n) => new Good(n),
  GetPropertyGameObject: (n) => new Good(n),
  getShopGood: (n) => new Good(n),
  getPrice: (n) => new Good(n).GetPrice(),
  getCurrency: (n) => new Good(n).GetCurrency(),
  isLockShopItem: (n) => new Good(n).locked(),
  getPurse: () => purse,
  getSoundEngine: () => sound,
  BuyObject: purchase,
  ActivationMiniGame: activateGame,
  getMaskPress: () => world.mask || 0,
  setMaskPress: (m) => (world.mask = m),
  setCatColor: (c) => (state.color = c),
  setFemale: (v) => {
    state.female = v
    actor('cat').id = catAtlas()
    actor('cat').setParam('female', v ? 1 : 0)
  },
  changeLang: offline,
  changeVibra: offline,
  changeNotif: offline,
  NewGame: () => (sceneRequest = 'reset'),
  NewCat: () => (sceneRequest = 'kitten'),
  getTimerRatingGame: () => 1e10,
  setTimerRatingGame: silent,
  getDeviceOS: () => 2,
  isDebug: () => false,
  newColor: () => new CatColor([255, 255, 255]),
  isChangeColor: (body, stripe) => {
    if (!purchase('change_cat_color')) return false
    state.coat = { body: body.GetBlendColor(), stripe: stripe.GetBlendColor() }
    tintCache.clear()
    return true
  },
  GetConfig: () => ({
    GetValue: (k) => data.config[k] || '',
    GetIntValue: (k) => +data.config[k] || 0,
    GetFloatValue: (k) => +data.config[k] || 0,
    GetBoolValue: () => false,
  }),
  getAdMng: () => ({ IsAvailableForShow: () => false, ClearCallBack: silent }),
  showInterstitialAd: silent,
  AnalyticEvent: silent,
  AnalyticEventWithParam: silent,
  isAuthorizedUser: () => true,
  IsCheckInternet: () => false,
  openURL: offline,
  signUp: offline,
  restore: offline,
  RatingGame: offline,
  setSceneLocation: (n) => (sceneRequest = n),
}
function initLua(folder) {
  // Only verified text chunks from the selected APK enter this environment.
  const { lua, L, interop, to_luastring, load } = fengari
  interop.push(L, bridge)
  lua.lua_setglobal(L, to_luastring('host'))
  load(`
 IwGxGetScreenWidth=function() return ${W} end
 IwGxGetScreenHeight=function() return ${H} end
 bit32={band=function(a,b) return a&b end, lshift=function(a,b) return a<<b end,
 bor=function(a,b) return a|b end, rshift=function(a,b) return a>>b end}
 RandomFloat=function(a,b) return a+math.random()*(b-a) end
 CreateCatColor=function() return host:newColor() end
 if not seed then seed=math.randomseed end
 math.randomseed=function(v) seed(math.floor(v%2147483647)) end
 RandomInt=function(a,b) return math.random(math.floor(a),math.floor(b)) end
 print=function() end
 CGame=setmetatable({}, {__index=function(t,k)
  return function(...) if select(1,...)==t then return host[k](host,select(2,...)) end
   assert(host[k],k)
   return host[k](host,...) end end})
 `)()
  const lookup = load('return function(key) return _G[key] end')()
  world.global = (k) => lookup.apply(k, [])
  for (const [name, bytes] of Object.entries(data.scripts)) {
    if (!name.startsWith('base/') && !name.startsWith(folder + '/')) continue
    if (name === 'home/adv.lua' || name === 'home/tv.lua') continue
    call(name, load(bytes, '@' + name))
  }
}
function go(name) {
  if (world) save()
  if (name === 'reset' || name === 'kitten') {
    if (name === 'reset') state = defaults()
    else {
      delete state.cat
      for (const scene of Object.values(state.scenes)) delete scene.cat
      state.birth = Date.now()
      state.coat = null
      state.editCat = true
    }
    name = 'home'
  }
  sceneRequest = null
  drag = null
  const map = data.maps[name]
  world = {
    name,
    map,
    actors: new Map(),
    gui: new GUIBridge(),
    time: 0,
    setPaused: (v) => (world.suspended = v),
    getActor: actor,
    getGUI: () => world.gui,
    getName: () => name,
    createActor,
    moveCamToActor: (n) => (world.camera = actor(n)?.point()[0] ?? world.camera),
    removeActor: (n) => world.actors.delete(n),
    dropGrabObject: silent,
    currentBackgroundSkin: (k) => state.skins[k] || 1,
    replaceBackgroundSkin: (k, v) => {
      state.skins[k] = v
      world.bg = background(name)
    },
  }
  if (map) {
    world.bg = background(name)
    map.objects.forEach((o, i) => world.actors.set(o.name, new Actor(o, i)))
  }
  initLua(name === 'match3' ? 'bejeweled' : name)
  if (map) {
    const restored = state.scenes[name]
    for (const o of map.objects) {
      const a = actor(o.name)
      if (restored?.[o.name]) Object.assign(a, restored[o.name])
      if (o.name === 'cat' && state.cat) a.values = state.cat
      if (a.name === 'adv') a.visible = false
      if (a.name === 'tv') a.playAnimation('tv_none', 0)
      if (a.script && a.name !== 'adv') a.api = world.global(a.script)
      a.event('onCreate')
    }

    world.moveCamToActor('cat')
  } else world.game = new Mini(name)
  call('initGUI', world.global('initGUI'))
  if (map) {
    call('UpdateCatParam', world.global('UpdateCatParam'), true)
    if (state.scenes[name] || name === 'garden') for (const a of world.actors.values()) a.event('onLoad')
    if (name === 'home' && state.scenes.home) resumeTutorial()
    if (state.editCat) {
      delete state.editCat
      call('kitten', world.global('SetCatParam'), true)
    }
  }
}
// Lua task closures cannot be persisted. Rebuild the current tutorial prompt
// from its flags and the saved bowl inventory on a cold start.
function resumeTutorial() {
  const t = state.tutorial
  const cat = actor('cat')
  if (t & 8192 || !t) return
  if (t === 1)
    call('resume', world.global('MessageBox'), 'descr_message_2', 8, 3, () =>
      settings.addStepTutorial(2),
    )
  if (t === 7 || t === 15 || t === 31 || t === 287 || t === 319) {
    world.moveCamToActor('bowl')
    const drink = t < 31
    if (actor('bowl').getParam(drink ? 'bowl_right' : 'bowl_left')) {
      if (t === 7 || t === 287) settings.addStepTutorial(drink ? 8 : 32)
      call('resume', cat.api.get(drink ? 'Drink' : 'Eat'))
    } else if (t === 15 || t === 319) {
      settings.addStepTutorial(drink ? 16 : 64)
      resumeTutorial()
    }
  }
  if (t === 383 || t === 2047) {
    const pet = t === 383
    const a = createActor(
      pet ? 'finger' : 'finger_clew',
      'locations/home/sprites/static2',
      -1,
      '',
      0,
      -1,
    )
    a.setParentActor(pet ? 'cat' : 'clew')
    a.playAnimation(pet ? 'hand' : 'hand_swipe', 0)
    world.moveCamToActor(a.parent)
  }
  if (t === 1023) world.moveCamToActor('phone')
  if (t === 4095 || t === 8191) {
    settings.addStepTutorial(4096)
    world.gui.getGuiByNameID('BT_MINIGAMES').setVisible(true)
  }
}
function inside([x, y, w, h], u, v) {
  return u >= x && u <= x + w && v >= y && v <= y + h
}
function step(dt) {
  if (sceneRequest) go(sceneRequest)
  world.time += dt
  state.time += dt
  const gui = world.gui
  if (world.map) {
    if (!gui.isOpenWindow()) {
      world.suspended = false
    }
    if (!world.suspended && !gui.isOpenWindow())
      for (const a of [...world.actors.values()]) {
        a.event('onProcess', dt)
        a.tick(dt)
      }
    const scale = H / world.bg.height
    const space = world.bg.width - W / scale
    world.left = space < 0 ? space / 2 : clamp(world.camera - W / scale / 2, 0, space)
    ctx.fillStyle = '#632f25'
    ctx.fillRect(0, 0, W, H)
    ctx.save()
    ctx.scale(scale, scale)
    ctx.translate(-world.left, 0)
    ctx.drawImage(world.bg, 0, 0)
    if (space < 0) {
      ctx.save()
      ctx.scale(-1, 1)
      ctx.drawImage(world.bg, 0, 0)
      ctx.drawImage(world.bg, -world.bg.width * 2, 0)
      ctx.restore()
    }
    world.order = [...world.actors.values()].sort((a, b) => a.layer - b.layer)
    for (const a of world.order) a.draw()
    ctx.restore()
  } else world.game.draw(dt, gui.isOpenWindow())
  for (const layout of gui.layouts) layout.tick(dt)
  gui.draw()
}
function loop(t) {
  if (!paused && !catchingUp && !away && !document.hidden && t - last >= 1000 / 40) {
    const dt = Math.min(0.125, (t - last) / 1000)
    last = t
    try {
      step(dt)
    } catch (e) {
      report('frame', e)
    }
  }
  requestAnimationFrame(loop)
}
function coords(e) {
  const r = canvas.getBoundingClientRect(),
    s = Math.min(r.width / W, r.height / H)
  return [(e.clientX - r.left - r.width / 2) / s + W / 2, (e.clientY - r.top - r.height / 2) / s + H / 2]
}
canvas.onpointerdown = (e) => {
  if (catchingUp || away || drag || !e.isPrimary || e.button !== 0) return
  const [x, y] = coords(e)
  if (!inside([0, 0, W, H], x, y)) return
  canvas.setPointerCapture(e.pointerId)
  if (music?.paused) sound.Resume()
  const s = world.bg?.height / H
  const target = world.gui.targets.findLast((t) => inside(t.box, x, y))
  const hits =
    target || world.gui.isOpenWindow()
      ? []
      : world.order?.filter(
          (a) =>
            a.hit &&
            a.visible &&
            a.api &&
            (a.grab || a.api.get('onReleased') || a.api.get('onPressed')) &&
            inside(a.hit, world.left + x * s, y * s),
        ) || []
  const a = hits.findLast((a) => a.mask && a.mask === world.mask) || hits.at(-1)
  const list = world.gui
    .getCurrentLayout()
    .children.find((c) => c.type === 'list' && inside(c.clip, x, y))
  drag = { x, y, id: e.pointerId, a, target, cam: world.camera, list, offset: list?.offset || 0 }
  a?.event('onPressed')
  if (!target && world.game && !world.gui.isOpenWindow()) world.game.press(x, y)
}
canvas.onpointermove = (e) => {
  if (!drag || e.pointerId !== drag.id) return
  const [x, y] = coords(e)
  if (drag.target?.slider && drag.target.horizontal) {
    drag.target.click(x)
    return
  }
  if (Math.hypot(x - drag.x, y - drag.y) < 10 && !drag.moved) return
  if (drag.list) {
    drag.list.offset = clamp(drag.offset + drag.y - y, 0, drag.list.overflow)
    drag.moved = true
    return
  }
  if (drag.target || world.gui.isOpenWindow() || !world.map) return
  const s = world.bg.height / H
  const a = drag.a
  if (a?.name === 'cat' && ((!drag.moved && Math.abs(y - drag.y) < Math.abs(x - drag.x)) || drag.pet)) {
    if (!drag.pet) a.event('onMotionStarted')
    drag.pet = true
  } else if (a?.grab) {
    if (!drag.moved) {
      a.grabbed = true
      a.event('onGrabbed')
    }
    a.x = clamp((world.left + x * s) / 64, 1, world.map.width - 1)
    a.y = clamp((y * s) / 64, 2, 15)
    const hit = world.order.findLast(
      (o) => o !== a && o.visible && o.hit && inside(o.hit, world.left + x * s, y * s),
    )
    a.event('onIntersected', hit?.name || '')
  } else world.camera = clamp(drag.cam + (drag.x - x) * s, (W * s) / 2, world.bg.width - (W * s) / 2)
  drag.moved = true
}
function finishPointer(e) {
  if (!drag || e.pointerId !== drag.id) return
  const { a, target, moved, pet: dragPet } = drag,
    [x, y] = coords(e)
  drag = null
  if (dragPet) a.event('onMotionEnded')
  else if (a?.grabbed) {
    a.grabbed = false
    a.event('onDropped')
    if (!a.tasks.length) a.freeFall()
  } else if (e.type !== 'pointerup' || moved) a?.event('onKillFocus')
  else if (target && inside(target.box, x, y)) target.click(x)
  else if (a) a.event('onReleased')
  save()
}
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = finishPointer
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onwheel = (e) => {
  const list = world.gui.getCurrentLayout().children.find((c) => c.type === 'list')
  if (list) list.offset = clamp((list.offset || 0) + e.deltaY, 0, list.overflow)
}
window.onkeydown = (e) => {
  if (!catchingUp && !away && world && e.key === 'Escape') {
    if (world.gui.isOpenWindow()) {
      const close = world.gui.targets.findLast((w) => w.n === 68 || (w.n === 0 && w.type === 'button'))
      if (close) close.click()
      else if (state.tutorial & 8192) world.gui.delTopLayout()
    } else if (world.game) sceneRequest = 'home'
  }
}
class ImportError extends Error {}
const APK_NAME = 'MewSim-1.4.1-Android15-16.apk'
const APK_BYTES = 100770629
const wrongAPK = () =>
  new ImportError(
    'Этот файл отличается от оригинального ' +
      APK_NAME +
      '. Выберите обычный релиз 1.4.1. Сборки 1.4.0 и 1.4.4 не поддерживаются.',
  )
async function boot(file) {
  if (!file || $('#choose').disabled || document.body.classList.contains('playing')) return
  lockImport(true)
  try {
    if (file.size !== APK_BYTES) throw wrongAPK()
    const remember = $('#remember').checked
    progress('Открытие файла…')
    let bytes
    try {
      bytes = new Uint8Array(await file.arrayBuffer())
    } catch {
      throw new ImportError(
        'Браузер не смог прочитать файл. Скачайте APK в память телефона ' +
          'и выберите его из папки «Загрузки».',
      )
    }
    data = await readAPK(bytes, async (message) => {
      progress(message)
      await new Promise((r) => setTimeout(r, 24))
    })
    const { width, height } = $('#play-area').getBoundingClientRect()
    W = Math.round(H * clamp(Math.max(width, height) / Math.min(width, height), 16 / 9, 21 / 9))
    canvas.width = W
    canvas.height = H
    state = defaults()
    try {
      Object.assign(state, JSON.parse(localStorage.getItem(KEY)))
    } catch {}
    go(state.scene || 'home')
    await refreshOffline(true)
    if (document.hidden) hideGame()
    step(0.001)
    if (remember)
      apkCache('put', file).catch(() =>
        note('Не удалось запомнить APK. При следующем запуске выберите его снова.'),
      )
    $('main').hidden = true
    canvas.hidden = false
    document.body.classList.add('playing')
    last = performance.now()
    requestAnimationFrame(loop)
    setInterval(save, 3000)
    progress('OK', 'ready')
  } catch (e) {
    if (!(e instanceof ImportError)) console.error(e.stack || e)
    music?.pause()
    world = data = state = null
    const message =
      e instanceof ImportError
        ? e.message
        : 'Не удалось открыть игру. Закройте другие вкладки, откройте HTML в Chrome и попробуйте снова.'
    progress('Ошибка. ' + message, 'error')
    lockImport(false)
    $('#choose').focus({ preventScroll: true })
  }
}
function apkCache(method, file) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('MewSim-local', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('import')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('import', method === 'get' ? 'readonly' : 'readwrite')
      const store = tx.objectStore('import')
      const req = method === 'put' ? store.put(file, APK_HASH) : store[method](APK_HASH)
      tx.oncomplete = () => {
        db.close()
        resolve(req.result)
      }
      tx.onabort = () => {
        db.close()
        reject(tx.error)
      }
    }
  })
}
apkCache('get')
  .then((file) => {
    if (!file) return
    $('#again').hidden = $('#forget').hidden = false
    $('#again').onclick = () => boot(file)
    $('#forget').onclick = async () => {
      lockImport(true)
      try {
        await apkCache('delete')
        $('#again').hidden = $('#forget').hidden = true
        $('#again').onclick = null
        progress('Копия APK удалена. Сохранение игры осталось в браузере.')
      } catch {
        progress('Ошибка. Браузер не смог удалить копию APK.', 'error')
      } finally {
        lockImport(false)
        $('#choose').focus({ preventScroll: true })
      }
    }
  })
  .catch(() => {
    $('#cache').hidden = true
  })
window.onpagehide = hideGame
window.onpageshow = showGame
document.onvisibilitychange = () => (document.hidden ? hideGame() : showGame())
$('#choose').onclick = () => $('#pick').click()
$('#pick').onchange = (e) => {
  const [file] = e.target.files
  // Reopening the picker must fire change again even if the same file is selected.
  e.target.value = ''
  boot(file)
}
