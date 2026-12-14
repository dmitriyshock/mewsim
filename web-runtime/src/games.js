'use strict'
// The APK has GUI scripts, but no Lua board/physics implementation.
// Level tables come from S3E. See README for the remaining approximations.
const unitPath = '@x/minigames/match3/bejeweled_units'
const cookiePath = '@x/minigames/memory/memory'
const heliPath = '@x/minigames/flappycat/flappycat'
function centerSprite(id, n, x, y, scale = 1) {
  const f = frame(id, n)
  if (f) sprite(id, n, x - (f.x + f.w / 2) * scale, y - (f.y + f.h / 2) * scale, scale)
}
function swap(a, i, j) {
  ;[a[i], a[j]] = [a[j], a[i]]
}
function matches(a) {
  const found = new Set()
  for (let i = 0; i < 64; i++)
    for (const d of [1, 8]) {
      if ((d === 1 && i % 8 >= 6) || i + 2 * d >= 64) continue
      if (a[i] === a[i + d] && a[i] === a[i + 2 * d]) for (let k = 0; k < 3; k++) found.add(i + k * d)
    }
  return found
}
function legal(a) {
  for (let i = 0; i < 64; i++)
    for (const d of [1, 8]) {
      if (i + d >= 64 || (d === 1 && i % 8 === 7)) continue
      swap(a, i, i + d)
      const count = matches(a).size
      swap(a, i, i + d)
      if (count) return [i, i + d]
    }
}
const activationBits = { match3: 6, memory: 12, flappycat: 13 }
function activateGame(name) {
  if (!Object.hasOwn(activationBits, name)) return false
  const flag = 1 << activationBits[name]
  if (state.property & flag) return true
  if (!purchase(name)) return false
  state.property |= flag
  save()
  return true
}
// ARM RandomInt uses unsigned 32-bit wraparound and an inclusive range.
// The browser supplies the initial seed. Subsequent boards share the stream.
function memoryRandom(seed) {
  return (size) => {
    seed = (Math.imul(seed, 0x343fd) + 0x269ec3) >>> 0
    return ((seed ^ (seed >>> 15)) >>> 0) % size
  }
}
function memoryBoard(level, random) {
  const [cols, rows, faces, , steps] = data.levels.memory[level - 1]
  const tiles = Array(cols * rows).fill(-1)
  const place = (face) => {
    for (let n = 0; n < 2; n++) {
      let slot
      do {
        slot = random(cols) + cols * random(rows)
      } while (tiles[slot] !== -1)
      tiles[slot] = face
    }
  }
  const bonuses = Math.floor(level / 10)
  for (let i = 0; i < bonuses; i++) place(steps ? 21 : 20)
  for (let i = 0; i < tiles.length / 2 - bonuses; i++) place(i % faces)
  return tiles
}
function matchLevel(level) {
  return (
    data.levels.match3[level - 1] || [Math.min(64, 20 + level), Math.max(2, 20 - level) * 60, 8, 500]
  )
}
// The Match3 board uses a different generator from the Memory deck.
function matchRandom(seed) {
  let state = BigInt(seed)
  return (size) => {
    state = BigInt.asUintN(64, 0x5851f42d4c957f2dn * state + 1n)
    return Number((state >> 32n) & 0x7fffffffn) % size
  }
}
function matchBoard([target, , colors], random, existingGold) {
  const tiles = Array(64)
  const gold = existingGold || new Set()
  for (let i = 63; i >= 0; i--) tiles[i] = random(colors)
  if (!existingGold) while (gold.size < target) gold.add(random(8) + random(8) * 8)
  for (;;) {
    const reroll = [...matches(tiles)].sort((a, b) => b - a)
    if (!reroll.length) return { tiles, gold }
    for (const i of reroll) tiles[i] = random(colors)
  }
}
// Screen coordinates are the pivots in the APK atlas, not bounding-box centers.
function flightLayout(width, height, level, seed) {
  const f = Math.fround
  const pilot = frame(heliPath, 13)
  const ground = frame(heliPath, 1)
  const top = frame(heliPath, 12)
  const gap = pilot.h * 3
  const spacing = f(pilot.w * 3 - level * f(pilot.w * f(0.01)))
  const speed = 200 + level * 3
  const low = f(height * f(0.24))
  const high = f(height * f(0.68))
  const band = f(f(high - low) * 0.125)
  const sample = (a, b) => {
    seed = (Math.imul(seed, 0x343fd) + 0x269ec3) >>> 0
    return f(a + f(b - a) * f((seed >>> 16) * f(1 / 65535)))
  }
  let x = width
  const gates = Array.from({ length: 10 + 6 * (level - 1) }, (_, i) => {
    const center =
      level % 4 || !i
        ? sample(low, high)
        : i % 2
          ? sample(f(high - band), high)
          : sample(low, f(low + band))
    const gate = { x, top: f(f(center - gap / 2) - top.h), bottom: f(center + gap / 2) }
    x = f(x + spacing)
    return gate
  })
  return {
    gates,
    gap,
    spacing,
    speed,
    ceiling: -pilot.y,
    floor: f(height - pilot.y - pilot.h - ground.h),
  }
}
function flightStep(gate, x, y, dt, speed, pilot) {
  const f = Math.fround
  const left = f(x + pilot.x),
    right = f(left + pilot.w)
  const top = f(y + pilot.y),
    bottom = f(top + pilot.h)
  const previous = gate.x
  gate.x = f(previous - f(dt) * speed)
  let hit = false,
    pass = false
  for (const id of [12, 11]) {
    const rock = frame(heliPath, id)
    const u = f(gate.x + rock.x)
    const v = f((id === 12 ? gate.top : gate.bottom) + rock.y)
    const edge = f(u + rock.w)
    if (left < edge && right > u && top < f(v + rock.h) && bottom > v) hit = true
    if (left < f(f(previous + rock.x) + rock.w) && left > edge) pass = true
  }
  return { hit, pass }
}
class Mini {
  constructor(name) {
    this.name = name
    this.memory = name === 'memory'
    this.flight = name === 'flappycat'
    if (this.memory) this.random = memoryRandom(Math.floor(Math.random() * 0x100000000))
    if (!this.memory && !this.flight) {
      const words = crypto.getRandomValues(new Uint32Array(2))
      this.random = matchRandom((BigInt(words[0]) << 32n) | BigInt(words[1]))
    }
    this.ReStart()
    play(
      'sounds/' + (this.flight ? 'back_flappycat' : this.memory ? 'back_memory' : 'bj_music') + '.mp3',
      true,
    )
  }
  getGUI() {
    return world.gui
  }
  GetCurLevel() {
    return this.level
  }
  GetAllScores() {
    return this.score
  }
  GetCoinsWin() {
    // The Lua activation window quotes the full amount before the user decides.
    if (this.memory) return this.level
    if (this.flight) return this.flightCoins
    return this.matchCoins
  }
  GetWinCoins() {
    return this.GetCoinsWin()
  }
  TakeMoney() {
    if (this.paid || !this.won) return
    const enabled = state.property & (1 << activationBits[this.name])
    const rate = +data.config[this.name + '_not_active_take_money']
    const amount = enabled ? this.GetCoinsWin() : Math.floor((this.level * rate) / 4)
    if (!Number.isSafeInteger(amount) || amount < 0) return
    state.balance[0] += amount
    this.paid = true
    save()
  }
  ReStart() {
    this.won = this.score = this.matchCoins = this.timeBank = this.flightCoins = 0
    this.level = 1
    this.paid = false
    this.ReStartLevel()
  }
  NextLevel() {
    this.level++
    if (this.memory && this.level > data.levels.memory.length) {
      this.TakeMoney()
      sceneRequest = 'home'
      return
    }
    this.ReStartLevel()
  }
  ReStartLevel() {
    this.elapsed = 0
    this.hint = 0
    this.phase = 'playing'
    this.first = -1
    this.second = -1
    this.hideAt = 0
    this.running = false
    if (this.memory) {
      const [cols, , , limit, steps] = data.levels.memory[this.level - 1]
      this.cols = cols
      this.steps = !!steps
      this.left = this.limit = limit
      this.tiles = memoryBoard(this.level, this.random)
      this.size = 126 * 1.1
    } else if (this.flight) {
      this.levelScore = 0
      this.y = H / 2
      this.v = 0
      this.scroll = 0
      this.passed = 0
      Object.assign(this, flightLayout(W, H, this.level, Math.floor(Math.random() * 0x100000000)))
    } else {
      const [, seconds, colors, points] = matchLevel(this.level)
      this.cols = 8
      this.size = 106
      this.left = this.limit = seconds
      this.colors = colors
      this.goldPoints = points
      this.newGems(false)
    }
  }
  gem() {
    return this.random(this.colors)
  }
  newGems(keepGold = true) {
    const level = matchLevel(this.level)
    const board = matchBoard(level, this.random, keepGold ? this.gold : undefined)
    this.tiles = board.tiles
    this.gold = board.gold
  }
  Hint() {
    if (!purchase(this.memory ? 'hint_mg_memory' : 'hint_mg_match3'))
      return note('Недостаточно средств для подсказки')
    this.hint = this.elapsed + 1.5
    if (!this.memory) this.suggestion = legal(this.tiles)
    else {
      const i = this.first < 0 ? this.tiles.findIndex((v) => v != null) : this.first
      this.suggestion = [i, this.tiles.findIndex((v, k) => k !== i && v === this.tiles[i])]
    }
  }
  BuyTime() {
    if (!purchase('buy_time_mg_match3')) return note('Недостаточно средств')
    const before = this.left
    this.left = Math.min(this.limit + 0.1, before + 20.1)
    const added = Math.trunc(this.left - before)
    call('AddMatch3Time', world.global('AddMatch3Time'), '+' + added)
  }
  end(win) {
    if (this.phase !== 'playing') return
    this.phase = win ? 'win' : 'loss'
    if (win) {
      this.won = this.level
      if (this.flight) {
        this.score += this.levelScore
        this.flightCoins += Math.floor(this.levelScore / 50)
      } else if (!this.memory) {
        // ARM adds the remaining float seconds and stores the rounded payout
        // only on completion. Mid-level changes do not alter the last award.
        const f = Math.fround
        this.timeBank = f(this.timeBank + f(this.left))
        const product = f(f(this.score) * this.timeBank)
        this.matchCoins = Math.trunc(f(product * f(0.00001) + 0.5))
      }
      state.levels[this.name] = Math.max(this.level, state.levels[this.name] || 0)
    }
    if (this.flight && !win) {
      play('sounds/crash_2.wav')
      call('FlappyCatGameOver', world.global('FlappyCatGameOver'))
    } else if (!win || (!this.flight && !this.memory)) {
      const fn = this.memory
        ? 'WindowMemoryTimeOver'
        : win
          ? 'WindowMatch3LevelWin'
          : 'WindowMatch3TimeOver'
      call(fn, world.global(fn))
      this.label('win_match3_scores', this.score)
      this.label('win_match3_time', Math.ceil(this.left))
      this.label('win_match3_money', this.GetCoinsWin())
    } else if (this.level % 4 === 0) {
      const fn = this.flight ? 'FlappyCatConfirmationTakeMoney' : 'WindowMemoryTakeMoney'
      call(fn, world.global(fn))
    } else this.NextLevel()
  }
  label(name, value) {
    world.gui.getGuiByNameID(name)?.setText(String(value))
  }
  press(x, y) {
    if (this.phase !== 'playing' || this.hideAt) return
    if (this.flight) {
      this.running = true
      this.v = -450
      play('sounds/tap.wav')
      return
    }
    const col = Math.floor((x - this.x0) / this.size),
      row = Math.floor((y - this.y0) / this.size)
    if (col < 0 || col >= this.cols || row < 0) return
    const i = row * this.cols + col,
      j = this.first,
      t = this.tiles
    if (t[i] == null || i === j) return
    if (this.memory) {
      play('sounds/misc_paper4.wav')
      if (this.steps) this.left = Math.max(0, this.left - 1)
      if (j < 0) this.first = i
      else {
        this.second = i
        this.hideAt = this.elapsed + 0.65
      }
    } else if (j < 0 || Math.abs((i % 8) - (j % 8)) + Math.abs((i >> 3) - (j >> 3)) !== 1) this.first = i
    else {
      this.first = -1
      swap(t, i, j)
      let found = matches(t)
      if (!found.size) {
        swap(t, i, j)
        return
      }
      play('sounds/bj_change.wav')
      let cascade = 1
      while (found.size) {
        for (const k of found) this.score += this.gold.delete(k) ? this.goldPoints : found.size * cascade
        cascade++
        for (let c = 0; c < 8; c++) {
          let write = c + 56
          for (let k = c + 56; k >= 0; k -= 8)
            if (!found.has(k)) {
              t[write] = t[k]
              write -= 8
            }
          for (; write >= 0; write -= 8) t[write] = this.gem()
        }
        found = matches(t)
      }
      if (!this.gold.size) this.end(true)
      else if (!legal(t)) this.newGems()
    }
  }
  draw(dt, blocked) {
    if (blocked) dt = 0
    else if (this.phase === 'win') this.NextLevel()
    else if (this.phase === 'loss') this.ReStart()
    this.elapsed += dt
    if (this.memory) {
      world.gui.getGuiByNameID('icon_time')?.setVisible(!this.steps)
      world.gui.getGuiByNameID('icon_steps')?.setVisible(this.steps)
    }
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, this.memory ? '#ffd989' : '#75cfea')
    bg.addColorStop(1, this.memory ? '#dc8967' : '#dcf3cf')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    if (this.flight) this.fly(dt)
    else {
      if (!this.steps) this.left = Math.max(0, this.left - dt)
      if (this.hideAt && this.elapsed >= this.hideAt) {
        const t = this.tiles
        if (t[this.first] === t[this.second]) {
          const face = t[this.first]
          if (face === 20) this.left += 8
          if (face === 21) this.left += 4
          this.score += 10
          t[this.first] = t[this.second] = null
        }
        this.first = this.second = -1
        this.hideAt = 0
        if (t.every((v) => v === null)) this.end(true)
      }
      if (!this.left && !this.hideAt && this.phase === 'playing') this.end(false)
      this.x0 = (W - this.cols * this.size) / 2
      this.y0 = (H - Math.ceil(this.tiles.length / this.cols) * this.size) / 2
      this.tiles.forEach((v, i) => {
        if (v == null) return
        const x = this.x0 + ((i % this.cols) + 0.5) * this.size,
          y = this.y0 + (Math.floor(i / this.cols) + 0.5) * this.size
        if (this.memory) {
          const show =
            (this.hint > this.elapsed && this.suggestion?.includes(i)) ||
            i === this.first ||
            i === this.second
          centerSprite(
            cookiePath,
            animated(cookiePath, (show ? 'card_open_' : 'card_close_') + v, 0),
            x,
            y,
          )
        } else {
          centerSprite(unitPath, this.gold.has(i) ? 1 : 0, x, y)
          centerSprite(unitPath, v + 2, x, y)
          if (this.first === i || (this.hint > this.elapsed && this.suggestion?.includes(i))) {
            ctx.strokeStyle = '#fff'
            ctx.lineWidth = 6
            ctx.strokeRect(x - 49, y - 49, 98, 98)
          }
        }
      })
    }
    for (const k of ['match3_scores', 'ID_SCORES'])
      this.label(k, this.flight ? this.levelScore : this.score)
    for (const k of ['level', 'ID_LEVEL']) this.label(k, this.level)
    for (const k of ['add_balance', 'ID_ADD_BALANCE'])
      this.label(k, this.memory ? this.level - 1 : this.GetCoinsWin())
    const sec = Math.max(0, Math.ceil(this.flight ? this.gates.length - this.passed : this.left))
    this.label(
      this.flight ? 'ID_TIME' : this.memory ? 'textbox' : 'match3_time',
      this.flight || this.steps
        ? String(sec)
        : Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'),
    )
    world.gui
      .getGuiByNameID(this.flight ? 'ID_PROGRESS_TIME' : 'progress_time')
      ?.setPercent(
        this.flight ? 1 - this.passed / this.gates.length : Math.min(1, this.left / this.limit),
      )
    caption('Часть механик экспериментальная', W / 2 - 340, 6, 680, 44, 25)
  }
  advanceFlight(dt) {
    const x = W * 0.25
    const flying = this.running && dt > 0 && this.phase === 'playing'
    const helicopter = animated(heliPath, 'helicopter_flight', this.elapsed)
    const pilot = frame(heliPath, helicopter)
    if (flying) {
      // Obstacles move and test the current pilot frame before flight integration.
      for (const g of this.gates) {
        if (g.passed) {
          g.x = Math.fround(g.x - this.speed * Math.fround(dt))
          continue
        }
        const event = flightStep(g, x, this.y, dt, this.speed, pilot)
        if (event.hit) {
          this.end(false)
          break
        }
        if (event.pass) {
          this.levelScore += 10 * this.level
          this.passed++
          g.passed = true
        }
      }
    }
    if (flying && this.phase === 'playing') {
      // At unit scale the native flight update adds 40 once per tick.
      // Only integration of the resulting velocity uses elapsed seconds.
      this.v = Math.fround(this.v + 40)
      this.y = Math.fround(this.y + Math.fround(dt) * this.v)
      this.scroll += this.speed * dt
      if (this.y < this.ceiling || this.y > this.floor) this.end(false)
      // The flight phase ends when the native remaining counter reaches zero.
      else if (this.passed === this.gates.length) this.end(true)
    }
  }
  fly(dt) {
    this.advanceFlight(dt)
    const x = W * 0.25
    const helicopter = animated(heliPath, 'helicopter_flight', this.elapsed)
    for (let i = 0; i < 5; i++) {
      centerSprite(
        heliPath,
        9 + (i % 2),
        (i * 510 - this.scroll * 0.2 + 12000) % 2400,
        120 + (i % 3) * 95,
      )
      centerSprite(heliPath, 3 + (i % 6), (i * 480 - this.scroll * 0.5 + 12000) % 2400, H - 190)
    }
    const ground = frame(heliPath, 1)
    for (let u = -(this.scroll % ground.w); u < W; u += ground.w) sprite(heliPath, 1, u, H - ground.h)
    for (const g of this.gates) {
      if (g.x > W || g.x + frame(heliPath, 12).w < 0) continue
      sprite(heliPath, 12, g.x, g.top)
      sprite(heliPath, 11, g.x, g.bottom)
    }
    sprite(heliPath, helicopter, x, this.y)
    const finish = this.gates.at(-1).x + 400
    if (this.level % 4 === 0)
      centerSprite(heliPath, animated(heliPath, 'bag', this.elapsed), finish, H / 2)
    if (!this.running) caption('Коснитесь экрана для взлёта', W / 2 - 450, H * 0.7, 900, 90)
  }
}
