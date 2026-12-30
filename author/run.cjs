const es = require('esbuild')
global.document = {
  createElement() {
    return {
      getContext() {
        return {
          createRadialGradient() {
            return { addColorStop() {} }
          },
          fillRect() {},
        }
      },
    }
  },
}
const src = es.buildSync({
  entryPoints: ['author/bake.js'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
}).outputFiles[0].text
new Function('require', 'module', 'exports', src)(require, module, exports)
