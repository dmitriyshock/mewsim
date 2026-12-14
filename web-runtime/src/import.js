'use strict'
const APK_HASH = '01ce26c35363083e1f645185f930f75f132358709a196cac140d212dbe48fee2'
const DNP_HASH = '5066f7d9f73a98ef6d53abd24bb5e21615f1c8cf3447f250ff38ae2174cf6bb4'
async function sha(bytes) {
  if (!globalThis.crypto?.subtle) return globalThis.sha256(bytes)
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
}
function check(ok, message) {
  if (!ok) throw Error(message)
}
const utf = new TextDecoder()
const xml = (b) => new DOMParser().parseFromString(utf.decode(b), 'application/xml').documentElement

// DTRZ directory. The recorded sizes are both unpacked lengths.
function unpackLua(bytes) {
  const start = bytes.findIndex((v, i) => v === 68 && utf.decode(bytes.subarray(i, i + 4)) === 'DTRZ')
  check(start >= 0, 'Нет DTRZ')
  const b = bytes.subarray(start),
    view = new DataView(b.buffer, b.byteOffset, b.length)
  const word = (i) => view.getUint16(i, true),
    num = (i) => view.getUint32(i, true)
  const count = word(4),
    folders = word(6)
  let pos = 9
  function string() {
    const end = b.indexOf(0, pos)
    check(end >= 0, 'Ошибка имени DTRZ')
    const name = utf.decode(b.subarray(pos, end))
    pos = end + 1
    return name
  }
  const names = Array.from({ length: count }, string),
    dirs = ['', ...Array.from({ length: folders - 1 }, string)]
  const entries = pos + 6 * count + 4,
    scripts = {}
  for (let i = 0; i < count; i++) {
    const row = pos + i * 6,
      entry = entries + word(row + 2) * 16
    const name = dirs[word(row)].replaceAll('\\', '/').replace(/^scripts\//, '') + '/' + names[i]
    check(num(entry + 12) === 512 && !(name in scripts), 'Ошибка записи DTRZ')
    const data = LZMA.decompress(b.subarray(num(entry)))
    check(data.length === num(entry + 4), 'Ошибка размера ' + name)
    scripts[name] = data
  }
  return scripts
}

// FL000, packaged offline price list. Read the constants directly from
// the verified 1.4.1 S3E. The game's RC6 variant interchanges P and Q.
function unpackTable(code, dat, config = false) {
  const data = dat.subarray(24)
  check(
    fflateCRC(data) >>> 0 === new DataView(dat.buffer, dat.byteOffset).getUint32(7, true),
    'CRC прайса',
  )
  const indices = config
    ? [0, 1, 2, 3, 4, 1, 5, 6, 7, 8, 9, 11, 13, 2, 10, 12]
    : [1, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
  const constants = []

  for (let i = config ? 0x9eb6c : 0xc43dc; i < (config ? 0x9ec18 : 0xc4490); i += 4) {
    const op = code.getUint32(i, true)
    if ((op & 0xff800000) === 0x52800000) constants.push((op >>> 5) & 255)
  }
  const key = Uint8Array.from(indices, (i) => constants[i])
  const rot = (x, n) => (x << n) | (x >>> -n)
  const s = Int32Array.from({ length: 44 }, (_, i) => 0x9e3779b9 + i * 0xb7e15163)
  const l = new Int32Array(key.buffer)
  let a = 0,
    b = 0
  for (let i = 0; i < 132; i++) {
    a = s[i % 44] = rot(s[i % 44] + a + b, 3)
    b = l[i % 4] = rot(l[i % 4] + a + b, a + b)
  }
  const words = new Int32Array(data.slice().buffer)
  for (let i = 0; i < words.length; i += 4) {
    let [a, b, c, d] = words.subarray(i, i + 4)
    a -= s[42]
    c -= s[43]
    for (let r = 20; r > 0; r--) {
      ;[a, b, c, d] = [d, a, b, c]
      const u = rot(Math.imul(d, 2 * d + 1), 5),
        t = rot(Math.imul(b, 2 * b + 1), 5)
      c = rot(c - s[2 * r + 1], -t) ^ u
      a = rot(a - s[2 * r], -u) ^ t
    }
    words.set([a, b - s[0], c, d - s[1]], i)
  }
  const text = utf.decode(words),
    end = text.lastIndexOf(config ? '</config>' : '</prices>')
  const root = new DOMParser().parseFromString(text.slice(0, end + 9), 'application/xml').documentElement
  if (config) {
    check(root.getAttribute('config_id') === 'CF000', 'Ошибка CF000')
    return Object.fromEntries(
      [...root.children]
        .filter((c) => /^(open_garden|format_discount_time|\w+_not_active_take_money)$/.test(c.tagName))
        .map((c) => [c.tagName, c.textContent]),
    )
  }
  check(root.getAttribute('segment_id') === 'FL000' && root.children.length === 158, 'Ошибка FL000')
  return Object.fromEntries(
    [...root.children].map((node) => [
      node.getAttribute('name'),
      Object.fromEntries(
        [...node.children].map((c) => [
          c.tagName,
          c.tagName === 'lock'
            ? {
                type: c.getAttribute('type'),
                description: c.getAttribute('description'),
                values: [...c.children].map((t) => t.textContent),
              }
            : c.textContent,
        ]),
      ),
    ]),
  )
}
function fflateCRC(data) {
  let crc = -1
  for (const x of data) {
    crc ^= x
    for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  return ~crc
}

function parseMap(data) {
  const root = xml(data)
  const attrs = (e) => Object.fromEntries([...e.attributes].map((a) => [a.name, a.value]))
  const layers = [...root.querySelectorAll('layer')].map((e) => ({
    ...attrs(e),
    tiles: [...e.querySelectorAll('tile')].map((t) => +t.getAttribute('gid')),
  }))
  const objects = [...root.querySelectorAll('objectgroup[name="objects"] object')].map((e) => ({
    ...attrs(e),
    ...Object.fromEntries(
      [...e.querySelectorAll('property')].map((p) => [p.getAttribute('name'), p.getAttribute('value')]),
    ),
  }))
  return { ...attrs(root), layers, objects }
}
// Only MOVZ W and STR W from the two verified constructors are data here.
// The dynamic Match3 record at index 15 is calculated in the game.
function readLevelTable(code, start, end, baseRegister, offset, width, count) {
  const registers = new Array(32)
  registers[31] = 0
  const values = new Array(count * width)
  for (let address = start; address < end; address += 4) {
    const word = code.getUint32(address, true)
    const register = word & 31
    if (word >>> 21 === 0x52800000 >>> 21) {
      registers[register] = (word >>> 5) & 0xffff
    } else if (word >>> 22 === 0xb9000000 >>> 22 && ((word >>> 5) & 31) === baseRegister) {
      const index = ((word >>> 10) & 0xfff) - offset / 4 - width
      if (index >= 0 && index < values.length) values[index] = registers[register]
    }
  }
  check(!values.includes(undefined), 'Неполная таблица уровней')
  return Array.from({ length: count }, (_, index) => values.slice(index * width, (index + 1) * width))
}
function readLevels(code) {
  return {
    memory: readLevelTable(code, 0xbd008, 0xbd284, 22, 0x60, 5, 25),
    match3: readLevelTable(code, 0xb42f0, 0xb44d0, 19, 0xd8, 4, 14),
  }
}
async function readAPK(bytes, progress) {
  await progress('Проверка версии APK…')
  if ((await sha(bytes)) !== APK_HASH) throw wrongAPK()
  await progress('Чтение ресурсов…')
  const files = fflate.unzipSync(bytes, {
    filter: ({ name }) =>
      /^assets\/(?:960\/|locations\/|cat\/|fonts\/|sounds\/|scripts\/|goods.xml|texts_ru.txt|temp\/tmp[37].dat|mewsim_dp_free_rel_aarch64.s3e)/.test(
        name,
      ),
  })
  const get = (n) => files['assets/' + n]
  check((await sha(get('scripts/scripts.dnp'))) === DNP_HASH, 'Изменён архив Lua')
  await progress('Распаковка Lua и прайса…')
  const scripts = unpackLua(get('scripts/scripts.dnp'))
  const code = new DataView(LZMA.decompress(get('mewsim_dp_free_rel_aarch64.s3e')).buffer)
  const levels = readLevels(code)
  const catalog = unpackTable(code, get('temp/tmp7.dat'))
  const config = unpackTable(code, get('temp/tmp3.dat'), true)
  const goods = Object.fromEntries(
    [...xml(get('goods.xml')).children].map((g) => [
      g.getAttribute('name'),
      Object.fromEntries([...g.attributes].map((a) => [a.name, a.value])),
    ]),
  )
  const texts = Object.fromEntries(
    new TextDecoder('utf-16le')
      .decode(get('texts_ru.txt'))
      .split(/\r?\n/)
      .filter((l) => l.includes('='))
      .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replaceAll('\\n', '\n')]),
  )
  const maps = {},
    atlases = {},
    sounds = {}
  for (const scene of ['home', 'garden'])
    maps[scene] = parseMap(get('locations/' + scene + '/map/tileset.xml'))
  await progress('Сборка сцен и анимаций…')
  const images = {}
  await Promise.all(
    Object.keys(files).map(async (file) => {
      const k = file.slice(7),
        id = k.slice(0, -4).replace(/^960\//, '@x/')
      if (k.endsWith('.bin')) atlases[id] = atlas(files[file], get(k.slice(0, -4) + '.ext'), id)
      if (k.endsWith('.png'))
        images[id] = await createImageBitmap(new Blob([files[file]], { type: 'image/png' }))
      if (k.endsWith('.ttf')) {
        const font = await new FontFace('Mew', files[file]).load()
        document.fonts.add(font)
      }
      if (k.startsWith('sounds/')) sounds[k] = URL.createObjectURL(new Blob([files[file]]))
    }),
  )
  return { images, atlases, maps, sounds, scripts, catalog, goods, texts, config, levels }
}
