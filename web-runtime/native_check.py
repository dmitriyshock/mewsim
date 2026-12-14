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
