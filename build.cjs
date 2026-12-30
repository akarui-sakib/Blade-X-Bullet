const fs = require('fs'),
  es = require('esbuild')
const js = es.buildSync({
  entryPoints: ['game.js'],
  bundle: true,
  minify: true,
  write: false,
  legalComments: 'inline',
}).outputFiles[0].text
const data = (file, type) =>
  'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64')
const audio = ['dragon', 'mixkit', 'freesound'].map((k) =>
  data(
    'assets/' + fs.readdirSync('assets').find((f) => f.startsWith(k)),
    k === 'mixkit' ? 'audio/wav' : 'audio/mpeg',
  ),
)
for (const who of ['samurai', 'cowboy'])
  for (const result of ['round', 'match'])
    audio.push(
      data('assets/voices/' + who + '-' + result + '.mp3', 'audio/mpeg'),
    )
const hero = data('assets/duelists.png', 'image/png')
fs.writeFileSync(
  'index.html',
  fs
    .readFileSync('template.html', 'utf8')
    .replace(
      'ART_STYLE',
      () => require('./ornaments.cjs')() + fs.readFileSync('title.css', 'utf8'),
    )
    .replace('TITLE_FONT', data('assets/shrine.woff', 'font/woff'))
    .replace('GROVE_IMG', data('assets/forest.jpg', 'image/jpeg'))
    .replace('THEME_AUDIO', data('assets/menu-theme.mp3', 'audio/mpeg'))
    .replace('MENU_AUDIO', data('assets/sword-slash-4.mp3', 'audio/mpeg'))
    .replace('ACTORS', () => fs.readFileSync('actors.html', 'utf8'))
    .replace('TITLE_MARK', () => fs.readFileSync('title-art.svg', 'utf8'))
    .replace('HERO_IMG', hero)
    .replace(
      'GAME_SRC',
      () =>
        'const rigBytes=' +
        JSON.stringify(
          ['Samurai', 'Cowboy'].map((n) =>
            fs.readFileSync('assets/' + n + '.glb').toString('base64'),
          ),
        ) +
        ';const forestBackdrop=' +
        JSON.stringify(
          fs.existsSync('assets/forest.jpg')
            ? data('assets/forest.jpg', 'image/jpeg')
            : '',
        ) +
        ';const clips=' +
        JSON.stringify(audio) +
        ';' +
        js,
    ),
)
// Cache names follow the compiled game so installed clients can upgrade.
const release = require('node:crypto').createHash('sha256')
for (const path of [
  'index.html',
  'manifest.webmanifest',
  'icon192.png',
  'icon512.png',
  'worker-template.js',
])
  release.update(fs.readFileSync(path))
fs.writeFileSync(
  'sw.js',
  fs
    .readFileSync('worker-template.js', 'utf8')
    .replace('BUILD_VERSION', release.digest('hex').slice(0, 16)),
)
