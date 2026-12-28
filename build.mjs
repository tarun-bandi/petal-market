import {readFileSync, writeFileSync, mkdirSync, readdirSync} from 'node:fs'
const read = name => readFileSync(name, 'utf8')
const qr = read('vendor/uqr.mjs').replace(/^export \{[^}]*\};/m, '')
const vendor = '/*! uqr 0.1.2\n'+read('vendor/uqr.LICENSE')+'*/\nconst makeQR = (() => {\n'+qr+'\nreturn renderSVG;\n})();'
const shared = read('garden.mjs').replace(/^export /gm, '')
const engine=read('engine.mjs').replace(/^import .*$/gm,'').replace(/^export /gm, '')
// Reuse the actual game rules in local tests. No server or database bindings.
const practiceEngine='const practiceEngine=(()=>{\n'+engine+'\nreturn {play,view}\n})()'
const html = read('index.html')
  .replace('/* STYLE */', () => read('style.css'))
  .replace('/* SCRIPT */', () => [vendor,shared,practiceEngine,read('artwork.js'),read('logos.js'),read('scoring.js'),read('stopwatch.js'),read('practice.js'),read('game.js')].join('\n'))
const assets = Object.fromEntries(readdirSync('art').map(file => [
  '/art/'+file, readFileSync('art/'+file).toString('base64')
]))
const page = 'const html = '+JSON.stringify(html)+';\nconst assets = '+JSON.stringify(assets)+';\n'
mkdirSync('dist/server',{recursive:true})
writeFileSync('page.mjs',page+'export default html;\nexport { assets };\n')
const server=read('server.mjs').replace(/^import .*$/gm,'')
writeFileSync('dist/server/index.js',page+shared+'\n'+engine+'\n'+server)
