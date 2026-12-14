"""Verify MewSim 1.4.1 and extract its Lua source for local comparison."""
import argparse
import hashlib
import lzma
from pathlib import Path
import struct
import zipfile

APK = '01ce26c35363083e1f645185f930f75f132358709a196cac140d212dbe48fee2'
DNP = '5066f7d9f73a98ef6d53abd24bb5e21615f1c8cf3447f250ff38ae2174cf6bb4'

def verify(data, digest):
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError('Expected the unmodified 1.4.1 Android 15–16 APK')

def extract(path):
    verify(path.read_bytes(), APK)
    with zipfile.ZipFile(path) as apk:
        blob = apk.read('assets/scripts/scripts.dnp')
    verify(blob, DNP)
    buf = blob[blob.index(b'DTRZ'):]
    count, folders = struct.unpack_from('<HH', buf, 4)
    i = 8

    def strings(n):
        nonlocal i
        result = []
        for _ in range(n):
            end = buf.index(b'\0', i)
            result.append(buf[i:end].decode('ascii'))
            i = end + 1
        return result

    names = strings(count + 1)[1:]
    dirs = [''] + strings(folders - 1)
    info = i + count * 6 + 4
    files = {}
    for j, name in enumerate(names):
        folder, index, stop = struct.unpack_from('<HHH', buf, i + 6*j)
        offset, size, size2, method = struct.unpack_from('<IIII', buf, info + index*16)
        if stop != 65535 or method != 512 or size != size2:
            raise ValueError('Unexpected entry')
        path = dirs[folder].replace(chr(92), '/').removeprefix('scripts/') + '/' + name
        decoder = lzma.LZMADecompressor(format=lzma.FORMAT_ALONE)
        data = decoder.decompress(buf[offset:])
        if len(data) != size or not decoder.eof or path in files:
            raise ValueError(path)
        files[path] = data
    return files

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk', type=Path)
    parser.add_argument('--out', type=Path, help='new directory, local use only')
    parser.add_argument('--compare', type=Path, help='compare with a previous extraction')
    args = parser.parse_args()
    files = extract(args.apk)
    if args.compare:
        previous = {p.relative_to(args.compare).as_posix(): p.read_bytes()
                    for p in args.compare.rglob('*.lua')}
        if previous != files:
            raise ValueError('File paths or uncompressed bytes differ')
    if args.out:
        args.out.mkdir(parents=True, exist_ok=False)
        for name, data in files.items():
            target = args.out / name
            target.parent.mkdir(exist_ok=True)
            target.write_bytes(data)
    print(f'{len(files)} Lua files, {sum(map(len, files.values()))} bytes')
