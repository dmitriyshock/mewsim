"""Execute isolated AArch64 arithmetic from the user's verified APK in Unicorn 2."""
import argparse
import hashlib
import json
import lzma
from pathlib import Path
import struct
from zipfile import ZipFile

from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM
from unicorn import arm64_const as reg
from extract import APK, verify

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('apk', type=Path)
args = parser.parse_args()
verify(args.apk.read_bytes(), APK)
with ZipFile(args.apk) as archive:
    code = lzma.decompress(archive.read('assets/mewsim_dp_free_rel_aarch64.s3e'))
cpu = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
base, obj = 0x1000000, 0x2000000
cpu.mem_map(base, 0x300000)
cpu.mem_write(base, code)
cpu.mem_map(obj, 0x10000)
cpu.reg_write(reg.UC_ARM64_REG_SP, obj + 0xf000)


def run(start, end):
    cpu.emu_start(base + start, base + end, count=500)
    assert cpu.reg_read(reg.UC_ARM64_REG_PC) == base + end


def put(offset, value):
    cpu.mem_write(obj + offset, struct.pack('<I', value))


def read(offset, size=1):
    return list(struct.unpack('<%dI' % size, cpu.mem_read(obj + offset, 4 * size)))


def table(offset, width, count):
    return [read(offset + i * width * 4, width) for i in range(1, count + 1)]


# The two constructors populate level data with ordinary register stores.
cpu.reg_write(reg.UC_ARM64_REG_X22, obj)
run(0xbd008, 0xbd284)
memory = table(0x60, 5, 25)
for register in (reg.UC_ARM64_REG_X19, reg.UC_ARM64_REG_X21, reg.UC_ARM64_REG_X26):
    cpu.reg_write(register, obj)
put(0x20, 8)
put(0x28, 8)
run(0xb42f0, 0xb44d0)
match3 = table(0xd8, 4, 14)
for level in (15, 16, 17, 18, 19, 20, 44, 45):
    put(0xb0, level)
    cpu.reg_write(reg.UC_ARM64_REG_X0, obj)
    run(0xba200, 0xba26c)
    assert read(0x1c8, 4) == [min(64, level + 20), 60 * max(2, 20 - level), 8, 500]

# Recreate the arguments immediately after the game's CF000 lookup.
payouts = {}
for game, start, end, offset, dest, rate in (
    ('match3', 0xb1b08, 0xb1b18, 0xb0, reg.UC_ARM64_REG_W20, 4),
    ('memory', 0xbf720, 0xbf73c, 0x268, reg.UC_ARM64_REG_W19, 2),
    ('flappycat', 0xa5b34, 0xa5b50, 0x7c, reg.UC_ARM64_REG_W20, 5),
):
    payouts[game] = []
    for level in (4, 8, 12, 24, 26):
        put(offset, level)
        cpu.reg_write(reg.UC_ARM64_REG_X19, obj)
        cpu.reg_write(reg.UC_ARM64_REG_X20, obj)
        cpu.reg_write(reg.UC_ARM64_REG_W0, rate)
        run(start, end)
        result = cpu.reg_read(dest)
        assert result == level * rate // 4
        payouts[game].append(result)

cpu.mem_write(obj + 0x10, struct.pack("<Q", obj))
for level in range(1, 26):
    cpu.reg_write(reg.UC_ARM64_REG_W2, level)
    cpu.reg_write(reg.UC_ARM64_REG_X0, obj)
    cpu.reg_write(reg.UC_ARM64_REG_X19, obj)
    run(0xa6b24, 0xa6b70)
    assert cpu.reg_read(reg.UC_ARM64_REG_W1) == 10 + (level - 1) * 6
    put(0x7c, level)
    put(0x98, 0)
    put(0x80, 10)
    run(0xa37b8, 0xa37d8)
    assert read(0x98) == [level * 10] and read(0x80) == [9]

levels = dict(memory=memory, match3=match3)
digest = hashlib.sha256(json.dumps(levels, separators=(',', ':')).encode()).hexdigest()
assert digest == '334d2f0a5152337141fe9d0b4aa8848c318efd683cf2d76aa8453b65e9cc92b2'
print(f'Level tables: {len(memory)} Memory, {len(match3)} Match3. SHA-256 {digest}')
print('Match3 formula verified at levels 15, 16, 17, 18, 19, 20, 44, 45')
print('FlappyCat: obstacle count and per-pass score checked at levels 1–25')
print('Payouts for levels 4, 8, 12, 24, 26', payouts)


def single(index):
    return struct.unpack('<f', struct.pack('<I', cpu.reg_read(index)))[0]


def offline_steps(milliseconds, cold, flags=0):
    """Run the timer and loop fragments, stopping before each scene callback."""
    previous = 1_700_000_000_000
    cpu.mem_write(obj + 0x78, struct.pack('<Q', previous))
    cpu.reg_write(reg.UC_ARM64_REG_X2, obj)
    cpu.reg_write(reg.UC_ARM64_REG_X20, previous + milliseconds)
    run(0x52838, 0x52850)
    cpu.reg_write(reg.UC_ARM64_REG_W2, flags)
    cpu.reg_write(reg.UC_ARM64_REG_W21, int(cold))
    if flags & 512 or milliseconds <= 0:
        run(0x52880, 0x52980 if flags & 512 else 0x5299c)
        return []
    run(0x52880, 0x528a0)
    cpu.reg_write(reg.UC_ARM64_REG_X20, obj)
    for offset in (0x780, 0):
        cpu.mem_write(obj + offset, struct.pack('<Q', obj))
    result = []
    while single(reg.UC_ARM64_REG_S8) > 0:
        run(0x528b4, 0x528d4)
        result.append(single(reg.UC_ARM64_REG_S0))
        run(0x52944, 0x5294c)
        assert len(result) < 100
    return result


for cold in (False, True):
    assert offline_steps(-1, cold) == offline_steps(0, cold) == offline_steps(125000, cold, 512) == []
    assert offline_steps(125000, cold) == ([125] if cold else [60, 60, 5])
    trace = offline_steps(605250, cold)
    assert trace == ([300, 300, 5.25] if cold else [60] * 10 + [5.25])
    print('RefreshOfflineTime', 'load' if cold else 'resume', trace)


# Follow the two card-selection branches. Skip animation and sound calls.
cpu.reg_write(reg.UC_ARM64_REG_X22, obj)
put(0x268, 1)
put(0x84, 1)  # first level, fifth word
cpu.mem_write(obj + 0x298, struct.pack('<f', 10))
cpu.mem_write(obj + 0x288, bytes(16))
cpu.mem_write(obj + 0xf058, bytes(8))
for slot, start, end, expected in ((0x288, 0xbcca4, 0xbccb8, 9), (0x290, 0xbcbf0, 0xbcbf4, 8)):
    cpu.reg_write(reg.UC_ARM64_REG_X20, obj + slot)
    run(start, end)
    assert read(slot)[0] == obj + slot
    run(0xbcd28 if slot == 0x288 else 0xbcc6c, 0xbcad8)
    assert struct.unpack('<f', cpu.mem_read(obj + 0x298, 4))[0] == expected
print('Memory card presses: 10 -> 9 -> 8')


def active(start, end, bit):
    # Scene -> game -> settings; stop on entry to the wallet call.
    for offset in (0, 0x10, 0x20):
        cpu.mem_write(obj + offset, struct.pack('<Q', obj))
    # For flight the scene's coin bank and settings flags have the same
    # offset in different structures, so use a separate settings object.
    cpu.mem_write(obj + 0x10, struct.pack('<Q', obj + 0x1000))
    put(0x10a0, 1 << bit)
    for r in (reg.UC_ARM64_REG_X0, reg.UC_ARM64_REG_X19, reg.UC_ARM64_REG_X20):
        cpu.reg_write(r, obj)
    run(start, end)
    assert cpu.reg_read(reg.UC_ARM64_REG_W1) == 0
    return cpu.reg_read(reg.UC_ARM64_REG_W2)


put(0x268, 4)
assert active(0xbf144, 0xbf160, 12) == 4
for points, bank, remaining, expected in (
        (2000, 300, 100, 8), (1500, 0, 100, 2), (4500, 0, 100, 5),
        (12345, 301.5, 62.25, 45)):
    cpu.mem_write(obj + 0xb4, struct.pack('<ffI', remaining, bank, points))
    run(0xb87a4, 0xb87d4)
    assert active(0xb190c, 0xb192c, 6) == expected
print('Activated Memory: 4. Match3: 8, 2, 5, 45')

# Convert the level score using the original tick loop, including the
# special zero-remainder path. Stop before scene allocation and audio.
put(0x9c, 0)
put(0xa0, 0)
put(0xa4, 0)
totals = []
for level, score in enumerate([100, 320, 660, 1120], 1):
    put(0x7c, level)
    put(0x98, score)
    run(0xa7378, 0xa6f78)
    for _ in range(2000):
        shown, target = struct.unpack('<ii', cpu.mem_read(obj + 0x94, 8))
        if target == shown and target <= 0:
            run(0xa72e4, 0xa77f4)
            run(0xa7f5c, 0xa6f78)
            break
        run(0xa72e4, 0xa6f78)
    else:
        raise AssertionError('score counter did not settle')
    totals.append(active(0xa5518, 0xa5534, 13))
print('Activated flight cumulative coins', totals)
assert totals == [2, 8, 21, 43]


# Keep the original RandomInt calls and collision retries. Supply only the
# allocator's already filled (-1) buffer, as at 0xc1764.
cpu.reg_write(reg.UC_ARM64_REG_X22, obj)
run(0xbd008, 0xbd284)
run(0x46f1c, 0x46f20)
seed_ptr = cpu.reg_read(reg.UC_ARM64_REG_X4) + 0x790
decks = []
for seed in (0, 1, 0xdeadbeef):
    cpu.mem_write(seed_ptr, struct.pack('<I', seed))
    for level, (cols, rows, *_) in enumerate(memory, 1):
        put(0x268, level)
        cpu.reg_write(reg.UC_ARM64_REG_X27, obj)
        run(0xc0c04, 0xc0c3c)
        assert cpu.reg_read(reg.UC_ARM64_REG_W22) == cols * rows
        cpu.mem_write(obj + 0x3000, b'\xff' * (cols * rows * 4))
        cpu.reg_write(reg.UC_ARM64_REG_X28, obj + 0x3000)
        cpu.emu_start(base + 0xc0c40, base + 0xc0d70, count=100000)
        assert cpu.reg_read(reg.UC_ARM64_REG_PC) == base + 0xc0d70
        decks.append(read(0x3000, cols * rows))
deck_hash = hashlib.sha256(json.dumps(decks, separators=(',', ':')).encode()).hexdigest()
print('Memory, 75 seeded boards:', deck_hash)
assert deck_hash == 'a2b927b4664518c3c97037a44c4a423024184b7487ce194650b722f5df957160'


# Normalized scale 1, height 960. Only the impulse and free flight are run.
# Supply the global scale pointer after the page-relative lookup.
cpu.reg_write(reg.UC_ARM64_REG_X19, obj)
cpu.reg_write(reg.UC_ARM64_REG_X0, obj + 0x4000)
cpu.mem_write(obj + 0x4000, struct.pack('<f', 1.0))
cpu.mem_write(obj + 0xb4, struct.pack('<f', 480.0))
cpu.reg_write(reg.UC_ARM64_REG_S1, 0)
run(0xa3eac, 0xa3ec0)
flight = []
for dt in (0.025, 0.04, 0.01, 0.033, 0.08):
    cpu.reg_write(reg.UC_ARM64_REG_S8, struct.unpack('<I', struct.pack('<f', dt))[0])
    run(0xa7304, 0xa730c)
    cpu.reg_write(reg.UC_ARM64_REG_X0, obj + 0x4000)
    run(0xa7310, 0xa734c)
    flight.append([read(0xb4)[0], read(0xc0)[0]])
print('FlappyCat y and vertical velocity as float32 bits:', flight)
assert flight == [[1139466240, 3284992000], [1138981274, 3283681280],
                  [1138873140, 3282370560], [1138559550, 3281059840],
                  [1137904190, 3279552512]]
