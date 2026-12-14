const assert = require('node:assert/strict')
const fs = require('node:fs'),
  path = require('node:path')
const { pathToFileURL } = require('node:url')
const puppeteer = require('puppeteer-core')
;(async () => {
  const android = path.resolve(process.argv[2] || '../release/MewSim-1.4.1-Android15-16.apk')
  const chrome = process.env.CHROME ? null : require('@sparticuz/chromium').default
  const browser = await puppeteer.launch({
    executablePath: chrome ? await chrome.executablePath() : process.env.CHROME,
    args: chrome ? chrome.args : [],
  })
  const errors = []
  const android14 = path.join(path.dirname(android), 'MewSim-1.4.0-Android16.apk')
  try {
    const page = await browser.newPage()
    const run = async (fn) => page.evaluate(fn)
    // Exercise the offline SHA-256 implementation when Web Crypto is unavailable.
    await page.evaluateOnNewDocument(() => {
      if (innerWidth === 1080 && globalThis.crypto)
        Object.defineProperty(crypto, 'subtle', { value: undefined })
    })
    const pathHTML = pathToFileURL(path.resolve(process.env.ENTRY || 'local/index.html')).href
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url())
    })
    page.on('console', (e) => {
      if (e.type() === 'error') console.error(e.text().slice(0, 290))
    })
    const shot = async (name) => {
      if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, name + '.png') })
    }
    const viewport = (width, height = 540) =>
      page.setViewport({ width, height, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
    async function choose(file) {
      const [chooser] = await Promise.all([page.waitForFileChooser(), page.tap('#choose')])
      await chooser.accept([file])
    }
    const importStatus = () =>
      page.waitForFunction(
        () => ['ready', 'error'].includes(document.querySelector('#status').dataset.state),
        { timeout: 90000 },
      )
    async function start() {
      await page.goto(pathHTML)
      if (await run(() => innerWidth === 1260)) {
        await page.waitForSelector('#again', { visible: true, timeout: 8000 })
        await page.tap('#again')
      } else {
        if (await run(() => innerWidth === 960)) await page.tap('#remember')
        await choose(android)
      }
      await importStatus()
      assert.equal(await run(() => document.querySelector('#status').textContent), 'OK')
      await run(() => {
        paused = true
        step(0.6)
      })
    }
    const advance = async (seconds = 0.6) =>
      page.evaluate((s) => {
        while (s > 0) {
          step(Math.min(0.2, s))
          s -= 0.2
        }
      }, seconds)
    const untilMessage = async () =>
      run(() => {
        for (let i = 0; i < 160 && !world.gui.isOpenWindow(); i++) step(0.25)
        return world.gui.getCurrentLayout().name
      })
    async function point(id) {
      return page.evaluate((id) => {
        const a = typeof id === 'string' ? actor(id) : null
        let box = a?.hit ?? world.gui.targets.findLast((w) => w.n === id)?.box
        if (!box)
          throw Error(
            'Missing ' +
              id +
              ' on ' +
              world.name +
              ' at ' +
              state.tutorial +
              ' / ' +
              world.gui.targets.map((w) => w.n),
          )
        let [x, y, w, h] = box
        x += w / 2
        y += h / 2
        if (a) {
          x = ((x - world.left) * H) / world.bg.height
          y = (y * H) / world.bg.height
        }
        const r = canvas.getBoundingClientRect()
        const s = Math.min(r.width / W, r.height / H)
        return [r.left + r.width / 2 + (x - W / 2) * s, r.top + r.height / 2 + (y - H / 2) * s]
      }, id)
    }
    async function tap(n, touch = false) {
      const [x, y] = await point(n)
      assert(
        x >= 0 && x <= (await run(() => innerWidth)) && y >= 0 && y <= (await run(() => innerHeight)),
        'outside: ' + [n, x, y],
      )
      if (touch) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
      await advance(0.8)
    }
    await viewport(360, 800)
    await page.goto(pathHTML)
    assert(await run(() => document.documentElement.scrollWidth === innerWidth))
    assert(await run(() => document.querySelector('#choose').getBoundingClientRect().height >= 48))
    const [cancelled] = await Promise.all([page.waitForFileChooser(), page.tap('#choose')])
    await cancelled.cancel()
    assert.equal(await run(() => document.querySelector('#status').textContent), '')
    // First reject a short file, then a different build with the exact same length.
    for (const invalid of [
      path.resolve('package.json'),
      ...(fs.existsSync(android14) ? [android14] : []),
    ]) {
      await choose(invalid)
      await importStatus()
      assert.match(await run(() => document.querySelector('#status').textContent), /Ошибка.*1\.4\.1/)
      assert(await run(() => !document.querySelector('#choose').disabled && canvas.hidden))
    }
    await choose(android)
    await importStatus()
    assert.equal(await run(() => document.querySelector('#status').dataset.state), 'ready')
    assert(await run(() => getComputedStyle(document.querySelector('#rotate')).display !== 'none'))
    await run(() => {
      paused = true
      step(0.6)
    })
    await viewport(800, 360)
    assert(await run(() => getComputedStyle(document.querySelector('#rotate')).display === 'none'))
    assert(await run(() => W / H > 2))
    await tap(68, true)
    assert(await run(() => world.gui.isOpenWindow()))
    console.log('Portrait picker, cancellation, wrong APK recovery and touch after rotation')
    // Reset the test profile before the full tutorial scenario.
    await run(() => {
      world = null
      localStorage.removeItem(KEY)
    })
    await viewport(960)
    await start()
    assert.deepEqual(
      await run(() => [
        Object.keys(data.scripts).length,
        Object.keys(data.catalog).length,
        Object.keys(data.atlases).length,
        +data.config.open_garden,
        +data.catalog.bowl_milk.price,
      ]),
      [109, 158, 151, 5, 39],
    )
    await run(() => {
      for (const [n, v] of Object.entries(data.scripts)) fengari.load(v, n)
    })
    assert.equal(
      await run(async () => {
        const bytes = new Uint8Array(653990)
        let i = 0
        for (const key of Object.keys(data.scripts).sort()) {
          bytes.set(data.scripts[key], i)
          i += data.scripts[key].length
        }
        return sha(bytes)
      }),
      'ee4ec3c67c333bf60b80005a53aba5c75abb9b472b92c553fbdb148cd49be474',
    )
    await shot('welcome')
    await tap(68, true)
    await tap(44)
    await tap(49, true)
    await shot('profile')
    await tap(1)
    await tap(68, true)
    assert.equal(await untilMessage(), 'MessageBox')
    await tap(68)
    await shot('bowl')
    await tap('bowl', true)
    await tap(77)
    await shot('water')
    await tap(37)
    await tap(68)
    assert.equal(await untilMessage(), 'MessageBox')
    await tap(68)
    await tap('bowl')
    await tap(78, true)
    await tap(68)
    await shot('food')
    await tap(37, true)
    await tap(68)
    assert.equal(await untilMessage(), 'MessageBox')
    await tap(68)
    await shot('fed')
    assert.deepEqual(
      await run(() => [
        state.balance[0],
        state.tutorial,
        actor('cat').getParam('thirst') < 0.26,
        actor('cat').getParam('hunger') < 0.16,
      ]),
      [0, 383, true, true],
    )
    const stroke = async (id, dx, dy, seconds) => {
      const [x, y] = await point(id)
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + dx, y + dy, { steps: 4 })
      await advance(seconds)
      await page.mouse.up()
      await advance()
    }
    await stroke('cat', 29, 0, 2.5)
    await tap(68)
    await tap('phone')
    await tap(74)
    await tap(37)
    await advance(4)
    await shot('toy')
    await stroke('clew', 45, -25, 0.3)
    assert.equal(await untilMessage(), 'MessageBox')
    for (let i = 0; i < 4; i++) await tap(68)
    await tap(5, true)
    await shot('menu')
    assert.equal(await run(() => state.tutorial), 16383)
    for (const [button, name] of [
      [136, 'memory'],
      [135, 'flappycat'],
      [134, 'match3'],
    ]) {
      await tap(button)
      await tap(68)
      assert.equal(await run(() => world.name), name)
      await shot(name)
      await page.touchscreen.tap(480, 270)
      await advance(0.05)
      await tap(4)
      await run(() => {
        world.gui
          .getCurrentLayout()
          .children.find((c) => c.text === tr('descr_yes'))
          .click()
        step(0.6)
      })
      assert.equal(await run(() => world.name), 'home')
      if (button !== 134) await tap(5)
    }
    // Match the complete JSON table against the independent Unicorn run.
    assert.equal(
      await run(() => sha(new TextEncoder().encode(JSON.stringify(data.levels)))),
      '334d2f0a5152337141fe9d0b4aa8848c318efd683cf2d76aa8453b65e9cc92b2',
    )
    assert.deepEqual(await run(() => [15, 19, 44].map(matchLevel)), [
      [35, 300, 8, 500],
      [39, 120, 8, 500],
      [64, 120, 8, 500],
    ])
    assert.equal(
      await run(() => {
        const boards = [0, 1, 0xdeadbeef].flatMap((seed) => {
          const random = memoryRandom(seed)
          return data.levels.memory.map((_, i) => memoryBoard(i + 1, random))
        })
        return sha(new TextEncoder().encode(JSON.stringify(boards)))
      }),
      'a2b927b4664518c3c97037a44c4a423024184b7487ce194650b722f5df957160',
    )
    console.log('75 Memory boards match Unicorn')
    assert.equal(
      await run(() => {
        const seeds = [
          0n,
          1n,
          2n,
          523n,
          0x7fffffffn,
          0xdeadbeefn,
          0x123456789abcdef0n,
          0xffffffffffffffffn,
        ]
        const fields = seeds.flatMap((seed) =>
          [...Array.from({ length: 16 }, (_, i) => i + 1), 20, 44, 45, 99].map((level) => {
            const { tiles, gold } = matchBoard(matchLevel(level), matchRandom(seed))
            return [tiles, [...gold].sort((a, b) => a - b)]
          }),
        )
        return sha(new TextEncoder().encode(JSON.stringify(fields)))
      }),
      '7426d0e68e21db57369840a9afe0436fbe846754790789e2d4752cf74c03d911',
    )
    console.log('160 Match3 boards including all gold tiles match ARM')
    assert.deepEqual(
      await run(async () => {
        const bits = (v) => new Uint32Array(new Float32Array([v]).buffer)[0]
        const layouts = []
        for (const width of [1707, 1920, 2240])
          for (const level of [1, 2, 4, 5, 8, 12, 25])
            for (const seed of [0, 1, 0xdeadbeef]) {
              const { gap, spacing, speed, gates, ceiling, floor } = flightLayout(
                width,
                960,
                level,
                seed,
              )
              if (ceiling !== 76 || floor !== 803) throw Error('Unexpected flight bounds')
              layouts.push(
                [
                  gap,
                  spacing,
                  speed,
                  ...gates.slice(0, 4).flatMap((g) => [g.x, g.top, g.x, g.bottom]),
                ].map(bits),
              )
            }
        const checks = []
        for (const x of [426.5, 480, 560])
          for (const center of [240, 480, 630])
            for (const dx of [-224, -223, -222.75, -220, -218, -215, -200, 0, 103, 104, 105, 109, 120])
              for (const dy of [-201, -125.25, -125, -124.75, 0, 142.75, 143, 143.25, 201])
                for (const dt of [0, 0.025, 0.04]) {
                  const gate = { x: x + dx, top: center - 201 - 690, bottom: center + 201 }
                  const { hit, pass } = flightStep(gate, x, center + dy, dt, 200, frame(heliPath, 13))
                  checks.push([+hit, +pass, bits(gate.x)])
                }
        const hash = (a) => sha(new TextEncoder().encode(JSON.stringify(a)))
        return [await hash(layouts), await hash(checks)]
      }),
      [
        'f4f0a93817191b5f9101a955e15ace05983a91ff8dbcbaeb6049932c174beb34',
        'dca20d53958c924f89b27beeb973942f9f434a99f8a6b6d6eae3cb5904169032',
      ],
    )
    console.log('63 gate layouts and 3159 collision / pass cases match ARM')
    // Run the same flight update used by the renderer. Skip only drawing and
    // audio in these accelerated stages. No direct writes to scores or passes.
    const flyRemaining = async () =>
      run(() => {
        const g = world.game,
          totals = [],
          audio = play
        play = () => {}
        try {
          for (let level = g.level; level <= 4; level++) {
            if (g.level !== level || g.phase !== 'playing') throw Error('Flight did not advance')
            Object.assign(g, flightLayout(W, H, level, 0))
            if (g.gates.length !== 10 + 6 * (level - 1)) throw Error('Gate count')
            for (let i = 0; i < 3300 && g.level === level && g.phase === 'playing'; i++) {
              const next = g.gates[g.passed] || g.gates.at(-1)
              const dy = g.y - (next.bottom - g.gap / 2)
              if (!g.running || (g.v > 0 && dy > 45) || (g.v > -420 && dy > 125 && next.x < W / 4 + 350))
                g.press(0, 0)
              g.elapsed += 1 / 30
              g.advanceFlight(1 / 30)
            }
            if (g.phase === 'loss' || g.won !== level)
              throw Error('Flight failed at ' + level + ' / ' + g.passed)
            totals.push(g.GetWinCoins())
          }
          step(0.01)
          if (g.score !== 2200 || g.passed !== 28)
            throw Error('Incomplete flight ' + g.score + ' / ' + g.passed)
          return totals
        } finally {
          play = audio
        }
      })
    const unlockCheckpoint = async (name) => {
      await page.evaluate((game) => {
        go(game)
        step(0.01)
      }, name)
      const tapTile = async (index) => {
        const xy = await page.evaluate((i) => {
          const g = world.game
          const r = canvas.getBoundingClientRect()
          const scale = Math.min(r.width / W, r.height / H)
          const x = g.x0 + ((i % g.cols) + 0.5) * g.size
          const y = g.y0 + (Math.floor(i / g.cols) + 0.5) * g.size
          return [r.left + r.width / 2 + (x - W / 2) * scale, r.top + r.height / 2 + (y - H / 2) * scale]
        }, index)
        await page.touchscreen.tap(...xy)
      }
      if (name === 'memory') {
        assert.deepEqual(await run(() => [world.game.tiles.length, world.game.left, world.game.steps]), [
          6,
          10,
          true,
        ])
        await advance(1)
        assert.equal(await run(() => world.game.left), 10)
        for (let level = 1; level <= 4; level++) {
          while (
            await page.evaluate((n) => world.game.level === n && world.game.phase === 'playing', level)
          ) {
            const [a, b] = await run(() => {
              const t = world.game.tiles
              const i = t.findIndex((v) => v != null)
              return [i, t.indexOf(t[i], i + 1)]
            })
            assert(a >= 0 && b > a)
            const left = await run(() => world.game.left)
            await tapTile(a)
            if (level === 1) assert.equal(await run(() => world.game.left), left - 1)
            await tapTile(b)
            if (level === 1) assert.equal(await run(() => world.game.left), left - 2)
            await advance(0.8)
          }
        }
      } else if (name === 'match3') {
        assert.deepEqual(
          await run(() => [world.game.gold.size, world.game.limit, world.game.colors]),
          [5, 120, 5],
        )
        for (let level = 1; level <= 4; level++) {
          if (await run(() => world.gui.getCurrentLayout().name === 'MessageBox')) await tap(68, true)
          // Select repeatable streams, leaving every objective on the board.
          const routes = [
            [
              4,
              [
                [54, 62],
                [8, 9],
                [51, 59],
                [1, 2],
                [1, 2],
                [11, 19],
                [35, 36],
              ],
            ],
            [
              0,
              [
                [36, 44],
                [3, 11],
                [5, 13],
                [48, 49],
                [32, 33],
                [45, 53],
                [20, 21],
                [55, 63],
              ],
            ],
            [
              3,
              [
                [51, 59],
                [53, 61],
                [5, 6],
                [6, 7],
                [11, 12],
                [16, 17],
              ],
            ],
            [
              32,
              [
                [31, 39],
                [33, 41],
                [53, 61],
                [53, 61],
                [26, 34],
                [26, 34],
                [54, 55],
                [33, 34],
                [15, 23],
                [14, 22],
              ],
            ],
          ]
          const [seed, moves] = routes[level - 1]
          assert(
            await page.evaluate((seed) => {
              const g = world.game
              g.random = matchRandom(seed)
              g.ReStartLevel()
              step(0.01)
              return g.gold.size === matchLevel(g.level)[0]
            }, seed),
          )
          for (const [a, b] of moves) {
            await tapTile(a)
            assert.equal(await run(() => world.game.first), a, 'Match3 first tap at level ' + level)
            await tapTile(b)
            await advance(0.05)
          }
          assert.deepEqual(
            await run(() => [world.game.phase, world.game.gold.size]),
            ['win', 0],
            'Match3 level ' + level,
          )
          await tap(68, true)
          if (level === 4 && (await run(() => world.gui.getCurrentLayout().name === 'MessageBox')))
            await tap(68, true)
        }
      } else {
        // A real hit at a mountain opens the APK's restart UI.
        await run(() => {
          const g = world.game
          Object.assign(g, flightLayout(W, H, 1, 0))
          g.gates[0].x = W / 4
          g.y = g.gates[0].bottom + 20
          step(0.01)
        })
        await page.touchscreen.tap(480, 270)
        await advance(0.03)
        assert.deepEqual(await run(() => [world.game.phase, world.gui.getCurrentLayout().name]), [
          'loss',
          'FlappyCatGameOver',
        ])
        await tapText('descr_yes')
        assert.deepEqual(await run(() => [world.game.level, world.game.phase, world.game.running]), [
          1,
          'playing',
          false,
        ])
        // Fly the entire first level with touch inputs at 30 simulated ticks/s.
        await run(() => {
          Object.assign(world.game, flightLayout(W, H, 1, 0))
        })
        let taps = 0
        for (; taps < 100; taps++) {
          await page.touchscreen.tap(480, 270)
          const result = await run(() => {
            const g = world.game
            if (!g.running || g.v !== -450) throw Error('Flight tap ignored')
            for (let i = 0; i < 90; i++) {
              step(1 / 30)
              if (g.level !== 1 || g.phase !== 'playing')
                return [g.level, g.phase, g.score, g.GetWinCoins(), g.passed, g.y]
              const next = g.gates[g.passed] || g.gates.at(-1)
              const dy = g.y - (next.bottom - g.gap / 2)
              if ((g.v > 0 && dy > 45) || (g.v > -420 && dy > 125 && next.x < W / 4 + 350)) return null
            }
            throw Error('No next flight input')
          })
          if (result) {
            assert.deepEqual(result.slice(0, 4), [2, 'playing', 100, 2], JSON.stringify(result))
            break
          }
        }
        assert(taps < 100)
        console.log('Match3 levels 1–4 cleared, flight hit, restart and 10 passes', taps + 1, 'taps')
        assert.deepEqual(
          await run(() => {
            const g = world.game
            const bits = (v) => new Uint32Array(new Float32Array([v]).buffer)[0]
            g.press(0, 0)
            const trace = [0.025, 0.04, 0.01, 0.033, 0.08].map((dt) => {
              g.fly(dt)
              return [bits(g.y), bits(g.v)]
            })
            g.ReStartLevel()
            return trace
          }),
          [
            [1139466240, 3284992000],
            [1138981274, 3283681280],
            [1138873140, 3282370560],
            [1138559550, 3281059840],
            [1137904190, 3279552512],
          ],
        )
        console.log('Flight impulse and five updates match ARM float32 bits')
        assert.deepEqual(await flyRemaining(), [8, 21, 43])
        console.log('FlappyCat levels 1–4, 76 passes, 2200 points')
        assert.equal(await run(() => world.game.phase), 'win')
        assert.equal(await run(() => world.game.levelScore), 28 * 40)
      }
      assert.equal(await run(() => world.game.level), 4)
      assert(await run(() => world.gui.isOpenWindow()))
    }
    async function tapText(text) {
      const [x, y] = await page.evaluate((key) => {
        const label = tr(key)
        const target = world.gui.targets.findLast((w) => w.text === label)
        if (!target) throw Error('Missing ' + key)
        const [x, y, w, h] = target.box
        const r = canvas.getBoundingClientRect()
        const scale = Math.min(r.width / W, r.height / H)
        return [
          r.left + r.width / 2 + (x + w / 2 - W / 2) * scale,
          r.top + r.height / 2 + (y + h / 2 - H / 2) * scale,
        ]
      }, text)
      await page.touchscreen.tap(x, y)
      await advance()
    }
    for (const [name, coins] of [
      ['memory', 2],
      ['match3', 4],
      ['flappycat', 5],
    ]) {
      const before = await run(() => state.balance[0])
      await unlockCheckpoint(name)
      assert.equal(await run(() => state.balance[0]), before)
      if (name === 'flappycat') await tap(68, true)
      else await tapText('descr_quit')
      await tap(68, true)
      await tapText('descr_quit')
      assert.deepEqual(
        await run(() => [
          world.name,
          state.balance[0],
          JSON.parse(localStorage.getItem(KEY)).balance[0],
        ]),
        ['home', before + coins, before + coins],
      )
    }
    console.log('Unicorn tables match. Lua payout windows persisted 2, 4 and 5 coins.')
    // Grant only the activation price in this disposable profile. Let the
    // APK's own purchase dialog set the flag, then exercise each payout UI.
    for (const [name, coins] of [
      ['memory', 4],
      ['match3', 45],
      ['flappycat', 43],
    ]) {
      const before = await page.evaluate((game) => {
        const balance = [...state.balance]
        const good = new Good(game)
        state.balance[good.GetCurrency()] += good.GetPrice()
        call('activate', world.global('WindowActivationMinigame'), game)
        step(0.01)
        return balance
      }, name)
      await tap(37, true)
      await tap(68, true)
      assert.deepEqual(
        await run(() => [
          world.name,
          state.balance,
          !!(state.property & (1 << activationBits[world.name])),
          faults,
        ]),
        [name, before, true, []],
      )
      if (await run(() => world.gui.getCurrentLayout().name === 'MessageBox')) await tap(68, true)
      // Use fixed reward inputs for Memory and Match3. Play all four flight levels.
      const payouts =
        name === 'flappycat'
          ? await flyRemaining()
          : await run(() => {
              const g = world.game
              g.level = 4
              g.ReStartLevel()
              if (!g.memory) {
                g.timeBank = 301.5
                g.left = 62.25
                g.score = 12345
              }
              g.end(true)
              step(0.01)
              return [g.GetCoinsWin()]
            })
      assert.deepEqual(payouts, name === 'flappycat' ? [2, 8, 21, 43] : [coins])
      if (name === 'match3') await tap(68, true)
      if (name === 'flappycat') await tap(68, true)
      else await tapText('descr_quit')
      assert.deepEqual(
        await run(() => [
          world.name,
          state.balance[0],
          JSON.parse(localStorage.getItem(KEY)).balance[0],
          faults,
        ]),
        ['home', before[0] + coins, before[0] + coins, []],
      )
      console.log('Activated payout', name, payouts)
    }
    // Keep the APK shop handler, bowl, actor callbacks and persistence real.
    // Control the clock and starting needs so a single drink crosses the threshold.
    await run(() => {
      call('shop', world.global('StartShopDrink'), 'bowl_water')
      step(0.1)
      if (world.global('GUI').get('shop').getCurrentGood().getName() !== 'bowl_water')
        throw Error('water not selected')
    })
    await tap(37, true)
    const setup = await run(() => {
      const cat = actor('cat')
      for (const [key, value] of Object.entries({
        hunger: 0.1,
        thirst: 0.749,
        sleep: 0.1,
        toilet: 0.1,
        health: 1,
        last_drink_obj: 0,
      }))
        cat.setParam(key, value)
      cat.playAnimation('none', 0)
      actor('bowl').setStrParam('last_drink_obj', 'none')
      const now = Date.now()
      Date.now = () => now
      window.dispatchEvent(new Event('pagehide'))
      Date.now = () => now + 60000
      document.dispatchEvent(new Event('visibilitychange'))
      const saved = JSON.parse(localStorage.getItem(KEY))
      return [
        saved.savedAt,
        saved.cat.thirst,
        saved.scenes.home.bowl_water.visible,
        saved.scenes.home.bowl_water.values.amount,
        saved.scenes.home.bowl.values.bowl_right,
        [...offlineSteps(605250, true, 0)],
        [...offlineSteps(605250, false, 0)],
        [...offlineSteps(125000, true, 512)],
        [...offlineSteps(-1, false, 0)],
        faults,
      ]
    })
    assert.deepEqual(setup.slice(1), [
      0.749694,
      true,
      1,
      1,
      [300, 300, 5.25],
      [...Array(10).fill(60), 5.25],
      [],
      [],
      [],
    ])
    await run(() => {
      window.dispatchEvent(new Event('pagehide'))
      const savedAt = state.savedAt
      Date.now = () => savedAt + 30000
      save()
      window.dispatchEvent(new Event('pagehide'))
    })
    assert.equal(await run(() => JSON.parse(localStorage.getItem(KEY)).savedAt), setup[0])
    const clock = await page.evaluateOnNewDocument((t) => {
      Date.now = () => t
    }, setup[0] + 65000)
    await viewport(1080)
    await start()
    const drank = await run(() => {
      const saved = JSON.parse(localStorage.getItem(KEY))
      const scene = saved.scenes.home
      return [
        saved.cat.thirst,
        saved.cat.hunger,
        saved.cat.last_drink_obj,
        scene.bowl.values.last_drink_obj,
        scene.bowl_water.visible,
        scene.bowl_water.values.amount,
        scene.bowl.values.bowl_right,
        faults,
      ]
    })
    console.log('Offline water after 60 s resume and 65 s reload', drank)
    assert(Math.abs(drank[0] - (0.749 + (125 * 0.000694) / 60 - 0.05)) < 1e-10)
    assert(Math.abs(drank[1] - (0.1 + (125 * 0.000694) / 60)) < 1e-10)
    assert.deepEqual(drank.slice(2), [1, 'bowl_water', false, 0, 0, []])
    await page.removeScriptToEvaluateOnNewDocument(clock.identifier)
    const progress = await run(() => {
      save()
      return [state.name, state.color, state.female, state.balance[0], state.tutorial]
    })
    console.log('Tutorial and mini-game round trips', progress)
    assert.deepEqual(await run(() => faults), [])
    for (const width of [1080, 1260]) {
      await viewport(width)
      await start()
      if (width === 1080) {
        assert.deepEqual(
          await run(() => [
            actor('cat').getParam('last_drink_obj'),
            actor('bowl').getStrParam('last_drink_obj'),
            actor('bowl_water').visible,
            actor('bowl_water').getParam('amount'),
            actor('bowl').getParam('bowl_right'),
          ]),
          drank.slice(2, -1),
        )
        assert(Math.abs((await run(() => actor('cat').getParam('thirst'))) - drank[0]) < 0.0001)
      }
      assert.equal(await run(() => !!crypto.subtle), width !== 1080)
      assert.deepEqual(
        await run(() => [state.name, state.color, state.female, state.balance[0], state.tutorial]),
        progress,
      )
      assert(
        await run(() =>
          world.gui.targets.every((t) => {
            const [x, y, w, h] = t.box
            return x + w / 2 >= 0 && x + w / 2 < W && y + h / 2 >= 0 && y + h / 2 < H
          }),
        ),
      )
      await shot('home' + width)
      await tap(5, true)
      await tap(0)
      await tap(3)
      await tap(0)
      if (width === 1080)
        await run(() => {
          for (const key of [
            'Drink',
            'Food',
            'Goodies',
            'Pharmacy',
            'Interior',
            'Toys',
            'Service',
            'Repair',
          ]) {
            call(key, world.global('StartShop' + key))
            const shop = world.global('GUI').get('shop')
            for (const item of shop.items) {
              shop.selectItem(item.name)
              call('TestShopItem', world.global('TestShopItem'))
              if (!item.info || !item.price) throw Error(item.name)
            }
            world.gui.delTopLayout()
          }
        })
      await run(() => {
        call('settings', world.global('WindowSettingsGame'))
        step(0.6)
      })
      await shot('settings')
      await tap(0)
      await run(() => {
        call('achievements', world.global('WindowAchivment'))
        step(0.6)
      })
      if (await run(() => world.gui.getCurrentLayout().name === 'MessageBox')) await tap(68, true)
      await shot('achievements')
      const listArea = await run(() => {
        const list = world.gui.getCurrentLayout().children.find((c) => c.type === 'list')
        const [x, y, w, h] = list.clip
        const r = canvas.getBoundingClientRect()
        const scale = Math.min(r.width / W, r.height / H)
        return [
          r.left + r.width / 2 + (x + w / 2 - W / 2) * scale,
          r.top + r.height / 2 + (y + h * 0.6 - H / 2) * scale,
        ]
      })
      await page.touchscreen.touchStart(...listArea)
      await page.touchscreen.touchMove(listArea[0], listArea[1] - 100)
      await page.touchscreen.touchEnd()
      await advance()
      assert(
        await run(() => {
          const layout = world.gui.getCurrentLayout()
          return (
            layout.name === 'WindowAchivment' &&
            layout.children.find((c) => c.type === 'list').offset > 0
          )
        }),
      )
      await run(() => {
        state.birth = Date.now() - 4 * 86400000
        go('home')
        step(0.6)
      })
      await tap(2)
      if (await run(() => world.gui.getCurrentLayout().name === 'MessageBox')) await tap(68)
      assert.equal(await run(() => world.name), 'garden')
      await shot('garden')
      await tap(138)
      assert.equal(await run(() => world.global('GUI').get('shop').items.length), 12)
      await tap(0)
      await tap(4)
      await run(() => {
        call('color', world.global('ChooseCatColor'))
        step(0.2)
      })
      await shot('salon')
      assert.deepEqual(await run(() => faults), [])
      console.log('Reload and layout', width, 540)
    }
    await page.goto(pathHTML)
    await page.waitForSelector('#forget', { visible: true })
    await page.tap('#forget')
    await page.waitForFunction(() => document.querySelector('#again').hidden)
    assert(await run(() => localStorage.getItem(KEY) !== null))
    await page.reload()
    assert.equal(await run(() => apkCache('get')), undefined)
    assert(await run(() => document.querySelector('#again').hidden))
    console.log('Cache removal preserves progress')
    assert.deepEqual(errors, [])
    console.log('No network requests or unhandled browser errors')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
