"""Run the APK's Match3 generation and flight geometry in the verified ARM VM."""

import hashlib
import json
import struct

from unicorn import UC_HOOK_CODE

from native_check import base, cpu, match3, obj, put, reg, run

# Stand in for allocation, destruction, and sprite setup. Keep the native
# random stream, board fill, sorted trees, group finder and replacement loop.


def pointer(addr, value):
    cpu.mem_write(addr, struct.pack("<Q", value))


def get(addr, fmt="Q"):
    return struct.unpack("<" + fmt, cpu.mem_read(addr, struct.calcsize("<" + fmt)))[0]


arena = obj + 0x10000
cpu.mem_map(arena, 0x100000)
pointer(base + 0x2B2328, obj + 0x800)
pointer(obj + 0x800, obj + 0x900)
board = obj + 0x1000
ptrs = obj + 0x1800
cells = obj + 0x2000
pointer(board + 8, ptrs)
pointer(board + 16, ptrs + 512)
pointer(board + 32, 8)
pointer(board + 40, 8)
for i, row in enumerate(match3, 1):
    cpu.mem_write(board + 0xD8 + 16 * i, struct.pack("<4I", *row))
for i in range(64):
    pointer(ptrs + i * 8, cells + 0x90 * i)
    pointer(cells + 0x90 * i, board)


def bridge(uc, address, size, user):
    global head
    pc = address - base
    x0 = uc.reg_read(reg.UC_ARM64_REG_X0)
    x1 = uc.reg_read(reg.UC_ARM64_REG_X1)
    if pc in (0x204714, 0x202D18):
        uc.reg_write(reg.UC_ARM64_REG_X0, head)
        head += (x0 + 15) & ~15
        assert head < arena + 0x100000
    elif pc == 0xA2E4C:
        pointer(x0 + 0x28, head)
        pointer(head, head)
        head += 16
        cpu.mem_write(x0 + 0x30, struct.pack("<I", x1))
    elif pc == 0xA0C04:
        cpu.mem_write(x0 + 0x20, struct.pack("<I", x1))
    elif pc == 0xA0718:
        pointer(x0 + 0x10, 0)
    uc.reg_write(reg.UC_ARM64_REG_PC, uc.reg_read(reg.UC_ARM64_REG_LR))


for addr in (0x204714, 0x202D18, 0x20471C, 0xA0718, 0xA0C04, 0xA2E4C):
    cpu.hook_add(UC_HOOK_CODE, bridge, begin=base + addr, end=base + addr)


def native_board(seed, level):
    global head
    head = arena
    pointer(obj + 0x9E8, seed)
    put(0x10B0, level)
    cpu.reg_write(reg.UC_ARM64_REG_SP, obj + 0xF000)
    cpu.reg_write(reg.UC_ARM64_REG_X0, board)
    cpu.emu_start(base + 0xBA200, base + 0xBA460, count=2000000)
    assert cpu.reg_read(reg.UC_ARM64_REG_PC) == base + 0xBA460
    tiles = [get(get(cells + i * 0x90 + 16) + 48, "I") for i in range(64)]
    gold = [i for i in range(64) if get(cells + i * 0x90 + 32, "I")]
    return [tiles, gold]


inputs = [0, 1, 2, 523, 0x7FFFFFFF, 0xDEADBEEF, 0x123456789ABCDEF0, 0xFFFFFFFFFFFFFFFF]
fixtures = []
for seed in inputs:
    for lev in [*range(1, 17), 20, 44, 45, 99]:
        tiles, gold = native_board(seed, lev)
        fixtures.append([tiles, gold])
mh = hashlib.sha256(json.dumps(fixtures, separators=(",", ":")).encode()).hexdigest()
print("Match3 160 fields:", mh)

assert mh == "7426d0e68e21db57369840a9afe0436fbe846754790789e2d4752cf74c03d911"
# Flight input fixtures are the rectangles of frames 13–16, 12, 11 and 1
# in the APK's 960 atlas. verify.cjs reads the frames from the selected file.
pilot = (-85, -76, 189, 134)
rock = (0, 0, 138, 690)
scene, gate = obj + 0x6000, obj + 0x6400
root = obj + 0x6600


def sprite(at, rect):
    pointer(at + 0x28, at + 0x80)
    pointer(at + 0x40, 0)
    pointer(at + 0x80 + 0x18, at + 0x120)
    pointer(at + 0x80 + 0x30, 0)
    cpu.mem_write(at + 0x120 + 0x40, struct.pack("<4f", *rect))


sprite(obj + 0x7000, pilot)
sprite(obj + 0x7200, rock)
pointer(scene + 0xA8, obj + 0x7000)
pointer(gate + 0x20, scene)
pointer(gate + 0x38, root)
pointer(gate + 0x40, 2)
pointer(gate + 0x48, 1)
pointer(gate + 0x50, 0)
pointer(gate + 0x18, obj + 0x6800)
pointer(obj + 0x6800, obj + 0x6810)
pointer(obj + 0x6810, base + 0x1000)
pointer(gate + 8, 0)
for i in (0, 1):
    node, part = root + 32 * (i + 1), obj + 0x6900 + i * 32
    pointer(node + 16, part)
    pointer(part, obj + 0x7200)


def collision_event(uc, address, size, user):
    global hit
    hit = True
    uc.reg_write(reg.UC_ARM64_REG_PC, uc.reg_read(reg.UC_ARM64_REG_LR))


cpu.hook_add(UC_HOOK_CODE, collision_event, begin=base + 0x1000, end=base + 0x1000)
cpu.hook_add(UC_HOOK_CODE, bridge, begin=base + 0x87554, end=base + 0x87554)


def native_gate(x, y, left, center, dt, speed):
    global hit
    hit = False
    for i in range(3):
        pointer(root + i * 32, root + (i + 1) % 3 * 32)
        pointer(root + i * 32 + 8, root + (i + 2) % 3 * 32)
    cpu.mem_write(scene + 0xB0, struct.pack("<fff", x, y, speed))
    cpu.mem_write(obj + 0x6908, struct.pack("<ff", left, center - 201 - 690))
    cpu.mem_write(obj + 0x6928, struct.pack("<ff", left, center + 201))
    cpu.reg_write(reg.UC_ARM64_REG_X0, gate)
    cpu.reg_write(reg.UC_ARM64_REG_X30, base + 0x1004)
    cpu.reg_write(reg.UC_ARM64_REG_S0, struct.unpack("<I", struct.pack("<f", dt))[0])
    cpu.reg_write(reg.UC_ARM64_REG_SP, obj + 0xF000)
    cpu.mem_write(gate + 0x4C, bytes(4))
    run(0xA23B8, 0x1004)
    return [int(hit), get(gate + 0x4C, "I"), get(obj + 0x6908, "I")]


def gate_cases():
    for x in (426.5, 480, 560):
        for center in (240, 480, 630):
            for horizontal in (
                -224,
                -223,
                -222.75,
                -220,
                -218,
                -215,
                -200,
                0,
                103,
                104,
                105,
                109,
                120,
            ):
                for vertical in (
                    -201,
                    -125.25,
                    -125,
                    -124.75,
                    0,
                    142.75,
                    143,
                    143.25,
                    201,
                ):
                    for dt in (0, 0.025, 0.04):
                        yield x, center + vertical, x + horizontal, center, dt, 200


checks = [native_gate(*params) for params in gate_cases()]
flight_hash = hashlib.sha256(
    json.dumps(checks, separators=(",", ":")).encode()
).hexdigest()
print(
    "Flight collisions",
    len(checks),
    sum(c[0] for c in checks),
    sum(c[1] for c in checks),
    flight_hash,
)
assert flight_hash == "dca20d53958c924f89b27beeb973942f9f434a99f8a6b6d6eae3cb5904169032"


# Build the first four gate pairs by running the native level setup and
# constructor with the same scale and viewport as the web renderer.
def bits(value):
    return struct.unpack("<I", struct.pack("<f", value))[0]


def make_rock(uc, address, size, user):
    assert uc.reg_read(reg.UC_ARM64_REG_W1) in (11, 12)
    pointer(uc.reg_read(reg.UC_ARM64_REG_X0), obj + 0x7200)
    uc.reg_write(reg.UC_ARM64_REG_PC, uc.reg_read(reg.UC_ARM64_REG_LR))


cpu.hook_add(UC_HOOK_CODE, make_rock, begin=base + 0xA1460, end=base + 0xA1460)
pointer(scene + 0x20, obj + 0x8000)
pointer(obj + 0x8010, obj + 0x8100)
pointer(base + 0x2B2090, obj + 0x8200)
put(0x8200, bits(1))
cpu.mem_write(scene + 0xC4, struct.pack("<4f", *pilot))
cpu.reg_write(reg.UC_ARM64_REG_X19, scene)
cpu.reg_write(reg.UC_ARM64_REG_S8, bits(960))
run(0xA4B8C, 0xA4BA0)
cpu.reg_write(reg.UC_ARM64_REG_S3, bits(99))
run(0xA4C38, 0xA4C64)
assert [get(scene + k, "f") for k in (0xD4, 0xD8)] == [76, 803]


def native_passages(width, level, seed):
    global head
    head = arena
    cpu.reg_write(reg.UC_ARM64_REG_X19, scene)
    put(0x607C, level)
    put(0x816C, width)
    put(0x8170, 960)
    run(0xA6B14, 0xA6BE4)
    cpu.reg_write(reg.UC_ARM64_REG_X19, gate)
    cpu.reg_write(reg.UC_ARM64_REG_S8, bits(960))
    cpu.reg_write(reg.UC_ARM64_REG_S9, bits(width))
    pointer(root, root)
    pointer(root + 8, root)
    cpu.mem_write(base + 0x2B4790, struct.pack("<I", seed))
    cpu.emu_start(base + 0xA1FCC, base + 0xA2118, count=5000)
    assert cpu.reg_read(reg.UC_ARM64_REG_PC) == base + 0xA2118
    coords = []
    node = get(root)
    while node != root:
        coords.extend(struct.unpack("<II", cpu.mem_read(get(node + 16) + 8, 8)))
        node = get(node)
        assert len(coords) <= 16
    assert len(coords) == 16
    return [get(scene + k, "I") for k in (0x88, 0x8C, 0xB8)] + coords


layout_tests = [
    native_passages(w, l, s)
    for w in (1707, 1920, 2240)
    for l in (1, 2, 4, 5, 8, 12, 25)
    for s in (0, 1, 0xDEADBEEF)
]
layout_hash = hashlib.sha256(
    json.dumps(layout_tests, separators=(",", ":")).encode()
).hexdigest()
print("First four obstacles, 63 layouts", layout_hash)

assert layout_hash == "f4f0a93817191b5f9101a955e15ace05983a91ff8dbcbaeb6049932c174beb34"
