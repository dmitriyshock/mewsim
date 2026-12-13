from pathlib import Path
import base64, re, zipfile

root = Path(__file__).resolve().parents[1]
parts = [root / "index.html", *sorted((root / "src").glob("*"))]
out = root / "dist"
out.mkdir(exist_ok=True)
output = out / "mewsim-v2-yandex.zip"
total = sum(p.stat().st_size for p in parts)
assert total < 100_000_000 and len(parts) >= 8
with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for source in parts:
        name = source.relative_to(root).as_posix()
        assert re.fullmatch(r"[a-z0-9._/-]+", name)
        archive.write(source, name)
with zipfile.ZipFile(output) as archive:
    assert archive.testzip() is None
    assert archive.namelist().count("index.html") == 1
print(f"{output.name}: {output.stat().st_size:,} bytes ZIP / {total:,} bytes unpacked")

page = (root / "index.html").read_text()
css = "\n".join((root / "src" / name).read_text() for name in ("style.css", "arcade-v2.css"))
scripts = [(root / "src" / name).read_text() for name in ("catalog-v2.js", "pet-v2.js", "arcade-v2.js", "platform.js", "main.js")]
scripts = [re.sub(r"(?m)^(?:import .*?;\s*$|export )", "", src) for src in scripts]
script = "\n".join(scripts).replace("await connect();", "await connect(window,{standalone:true});")
assert "</script" not in script.lower()
def data(name):
    asset = (root / "src" / name).read_bytes()
    return "data:image/svg+xml;base64," + base64.b64encode(asset).decode()
page = page.replace("./src/icon.svg", data("icon.svg"))
page = page.replace('<link rel="stylesheet" href="./src/style.css"><link rel="stylesheet" href="./src/arcade-v2.css">', '<style>'+css+'</style>')
page = page.replace('<script type="module" src="./src/main.js"></script>', '<script type="module">'+script+'</script>')
(out / "mewsim-v2-offline.html").write_text(page)
