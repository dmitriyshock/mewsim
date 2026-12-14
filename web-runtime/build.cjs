const fs = require('node:fs')
const read = (file) => fs.readFileSync(file, 'utf8')
fs.mkdirSync('local', { recursive: true })
const libs = [
  'fflate/umd/index.js',
  'lzma/src/lzma-d.js',
  'fengari-web/dist/fengari-web.js',
  'js-sha256/build/sha256.min.js',
]
const scripts = libs.map((file) =>
  read('node_modules/' + file)
    .replace('Function("return ()=>void 0;")', '(()=>()=>void 0)')
    .replace(
      'return decode($toByteArray(this$static.d.output))',
      'return new Uint8Array($toByteArray(this$static.d.output))',
    ),
)
scripts.push(
  ...['import', 'sprites', 'gui', 'actors', 'games', 'app'].map((n) => read('src/' + n + '.js')),
)
const licenses = ['fengari', 'fengari-interop', 'fengari-web', 'fflate', 'lzma', 'sprintf-js']
  .map((k) => k + '\n' + read('node_modules/' + k + '/LICENSE'))
  .concat('js-sha256\n' + read('node_modules/js-sha256/LICENSE.txt'))
  .join('\n')
scripts.push('/*\n' + licenses.replaceAll('*/', '* /') + '\n*/')
const html = read('src/index.html').replace('<!--scripts-->', () =>
  scripts.map((s) => '<script>\n' + s.replace(/<\/script/gi, '<\\/script') + '\n</script>').join('\n'),
)
fs.writeFileSync('local/index.html', html)
