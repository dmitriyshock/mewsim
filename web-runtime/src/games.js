'use strict'
// The APK has GUI scripts, but no Lua board/physics implementation.
// Explicitly labelled provisional playfields, separate from the Lua HUD.
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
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
const gem = () => Math.floor(Math.random() * 6)
class Mini {
  constructor(name) {
    this.name = name
    this.memory = name === 'memory'
    this.flight = name === 'flappycat'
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
    return Math.floor(this.won / 4) * Number(data.config[this.name + '_not_active_take_money'])
  }
  GetWinCoins() {
    return this.GetCoinsWin()
  }
  TakeMoney() {
    if (this.paid) return
    state.balance[0] += this.GetCoinsWin()
    this.paid = true
    save()
  }
  ReStart() {
    this.won = this.score = 0
    this.level = 1
    this.paid = false
    this.ReStartLevel()
  }
  NextLevel() {
    this.level++
    this.ReStartLevel()
  }
  ReStartLevel() {
    this.left = 60
    this.elapsed = 0
    this.hint = 0
    this.phase = 'playing'
    this.first = -1
    this.second = -1
    this.hideAt = 0
    this.running = false
    if (this.memory) {
      const pairs = Math.min(12, 4 + 2 * (this.level - 1))
      this.cols = pairs <= 8 ? 4 : 5 + (pairs === 12 ? 1 : 0)
      this.tiles = shuffle(Array.from({ length: 2 * pairs }, (_, i) => 1 + (i >> 1)))
      this.size = 155
    } else if (this.flight) {
      this.y = H / 2
      this.v = 0
      this.scroll = 0
      this.gates = Array.from({ length: 3 + this.level }, (_, i) => ({
        x: W * 0.72 + 560 * i,
        y: 300 + Math.random() * 360,
      }))
    } else {
      this.cols = 8
      this.size = 106
      this.gold = new Set(shuffle([...Array(64).keys()]).slice(0, Math.min(64, 6 + 2 * this.level)))
      this.newGems()
    }
  }
  newGems() {
    do {
      const t = (this.tiles = [])
      for (let i = 0; i < 64; i++) {
        let g
        do {
          g = gem()
        } while (
          (i % 8 >= 2 && g === t[i - 1] && g === t[i - 2]) ||
          (i >= 16 && g === t[i - 8] && g === t[i - 16])
        )
        t.push(g)
      }
    } while (!legal(this.tiles))
  }
  Hint() {
    if (!purchase(this.memory ? 'hint_mg_memory' : 'hint_mg_match3'))
      return note('Недостаточно средств для подсказки')
    this.hint = this.elapsed + 1.5
    if (!this.memory) this.suggestion = legal(this.tiles)
  }
  BuyTime() {
    if (purchase('buy_time_mg_match3')) this.left += 10
    else note('Недостаточно средств')
  }
  end(win) {
    if (this.phase !== 'playing') return
    this.phase = win ? 'win' : 'loss'
    if (win) {
      this.won = this.level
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
      this.v = -460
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
      while (found.size) {
        this.score += found.size
        for (const k of found) this.gold.delete(k)
        for (let c = 0; c < 8; c++) {
          let write = c + 56
          for (let k = c + 56; k >= 0; k -= 8)
            if (!found.has(k)) {
              t[write] = t[k]
              write -= 8
            }
          for (; write >= 0; write -= 8) t[write] = gem()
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
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, this.memory ? '#ffd989' : '#75cfea')
    bg.addColorStop(1, this.memory ? '#dc8967' : '#dcf3cf')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    if (this.flight) this.fly(dt)
    else {
      this.left = Math.max(0, this.left - dt)
      if (this.hideAt && this.elapsed >= this.hideAt) {
        const t = this.tiles
        if (t[this.first] === t[this.second]) {
          this.score++
          t[this.first] = t[this.second] = null
        }
        this.first = this.second = -1
        this.hideAt = 0
        if (t.every((v) => v === null)) this.end(true)
      }
      if (!this.left) this.end(false)
      this.x0 = (W - this.cols * this.size) / 2
      this.y0 = (H - Math.ceil(this.tiles.length / this.cols) * this.size) / 2
      this.tiles.forEach((v, i) => {
        if (v == null) return
        const x = this.x0 + ((i % this.cols) + 0.5) * this.size,
          y = this.y0 + (Math.floor(i / this.cols) + 0.5) * this.size
        if (this.memory) {
          const show = this.hint > this.elapsed || i === this.first || i === this.second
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
    for (const k of ['match3_scores', 'ID_SCORES']) this.label(k, this.score)
    for (const k of ['level', 'ID_LEVEL']) this.label(k, this.level)
    for (const k of ['add_balance', 'ID_ADD_BALANCE']) this.label(k, this.GetCoinsWin())
    const sec = Math.max(0, Math.ceil(this.flight ? this.elapsed : this.left))
    this.label(
      this.flight ? 'ID_TIME' : this.memory ? 'textbox' : 'match3_time',
      Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'),
    )
    world.gui
      .getGuiByNameID(this.flight ? 'ID_PROGRESS_TIME' : 'progress_time')
      ?.setPercent(this.flight ? this.scroll / (this.gates.at(-1).x + 200) : this.left / 60)
    caption('Экспериментальные правила', W / 2 - 340, 6, 680, 44, 25)
  }
  fly(dt) {
    const x = W * 0.3
    if (this.running && dt) {
      this.v += 1200 * dt
      this.y += this.v * dt
      this.scroll += 300 * dt
      if (this.y < 45 || this.y > H - 125) this.end(false)
    }
    for (let i = 0; i < 5; i++) {
      centerSprite(
        heliPath,
        9 + (i % 2),
        (i * 510 - this.scroll * 0.2 + 12000) % 2400,
        120 + (i % 3) * 95,
      )
      centerSprite(heliPath, 3 + (i % 6), (i * 480 - this.scroll * 0.5 + 12000) % 2400, H - 190)
    }
    for (let i = 0; i < 5; i++) centerSprite(heliPath, 1, 384 + i * 768 - (this.scroll % 768), H - 48)
    for (const g of this.gates) {
      const u = g.x - this.scroll
      centerSprite(heliPath, 11, u, g.y + 535)
      centerSprite(heliPath, 12, u, g.y - 535)
      if (Math.abs(u - x) < 112 && Math.abs(this.y - g.y) > 145) this.end(false)
      if (u < x - 112 && !g.passed) {
        this.score++
        g.passed = true
      }
    }
    centerSprite(heliPath, animated(heliPath, 'helicopter_flight', this.elapsed), x, this.y, 0.75)
    const finish = this.gates.at(-1).x + 400 - this.scroll
    if (this.level % 4 === 0)
      centerSprite(heliPath, animated(heliPath, 'bag', this.elapsed), finish, H / 2)
    if (finish <= x) this.end(true)
    if (!this.running) caption('Коснитесь экрана для взлёта', W / 2 - 450, H * 0.7, 900, 90)
  }
}
