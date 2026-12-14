"""Run the APK's Match3 generation and flight geometry in the verified ARM VM."""
import hashlib
import json
import struct

from native_check import base, cpu, match3, obj, put, reg, run
from unicorn import UC_HOOK_CODE

# Stand in for allocation, destruction, and sprite setup. Keep the native
# random stream, board fill, sorted trees, group finder and replacement loop.

def pointer(addr, value):
    cpu.mem_write(addr, struct.pack('<Q', value))

def get(addr, fmt='Q'):
    return struct.unpack('<'+fmt, cpu.mem_read(addr,struct.calcsize('<'+fmt)))[0]

arena = obj + 0x10000
cpu.mem_map(arena, 0x100000)
pointer(base + 0x2b2328, obj+0x800)
pointer(obj+0x800, obj+0x900)
board = obj+0x1000
ptrs = obj+0x1800
cells = obj+0x2000
pointer(board+8,ptrs)
pointer(board+16,ptrs+512)
pointer(board+32,8)
pointer(board+40,8)
for i,row in enumerate(match3,1):
    cpu.mem_write(board+0xd8+16*i,struct.pack('<4I',*row))
for i in range(64):
    pointer(ptrs+i*8,cells+0x90*i)
    pointer(cells+0x90*i,board)


def bridge(uc, address, size, user):
    global head
    pc = address-base
    x0 = uc.reg_read(reg.UC_ARM64_REG_X0)
    x1 = uc.reg_read(reg.UC_ARM64_REG_X1)
    if pc in (0x204714,0x202d18):
        uc.reg_write(reg.UC_ARM64_REG_X0,head)
        head += (x0+15)&~15
        assert head < arena+0x100000
    elif pc==0xa2e4c:
        pointer(x0+0x28,head)
        pointer(head,head)
        head+=16
        cpu.mem_write(x0+0x30,struct.pack('<I',x1))
    elif pc==0xa0c04:
        cpu.mem_write(x0+0x20,struct.pack('<I',x1))
    elif pc==0xa0718:
        pointer(x0+0x10,0)
    uc.reg_write(reg.UC_ARM64_REG_PC, uc.reg_read(reg.UC_ARM64_REG_LR))


for addr in (0x204714,0x202d18,0x20471c,0xa0718,0xa0c04,0xa2e4c):
    cpu.hook_add(UC_HOOK_CODE, bridge, begin=base+addr, end=base+addr)


def native_board(seed,level):
    global head
    head=arena
    pointer(obj+0x9e8,seed)
    put(0x10b0,level)
    cpu.reg_write(reg.UC_ARM64_REG_SP,obj+0xf000)
    cpu.reg_write(reg.UC_ARM64_REG_X0,board)
    cpu.emu_start(base+0xba200,base+0xba460,count=2000000)
    assert cpu.reg_read(reg.UC_ARM64_REG_PC)==base+0xba460
    tiles = [get(get(cells+i*0x90+16)+48,'I') for i in range(64)]
    gold = [i for i in range(64) if get(cells+i*0x90+32,'I')]
    return [tiles, gold]

inputs = [0, 1, 2, 523, 0x7fffffff, 0xdeadbeef, 0x123456789abcdef0, 0xffffffffffffffff]
fixtures = []
for seed in inputs:
    for lev in [*range(1, 17), 20, 44, 45, 99]:
        tiles, gold = native_board(seed,lev)
        fixtures.append([tiles, gold])
mh = hashlib.sha256(json.dumps(fixtures,separators=(',', ':')).encode()).hexdigest()
print('Match3 160 fields:',mh)

assert mh == '7426d0e68e21db57369840a9afe0436fbe846754790789e2d4752cf74c03d911'
