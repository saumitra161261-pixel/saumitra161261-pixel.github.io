// Create a portable copy with inline, content-hashed CSS and JavaScript.
// No dependencies or external resources are needed to run the result.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const hash = text => createHash('sha256').update(text).digest('base64')
const moduleImport = "import { checkPayslip } from './check.js'"
const css = read('style.css')
const demo = read('demo.js')
const core = read('check.js')
assert(demo.startsWith(moduleImport))
assert(core.includes('export function checkPayslip'))
const js = core.replace('export function checkPayslip', 'function checkPayslip') + '\n' + demo.slice(moduleImport.length)
assert(!/<\/script/i.test(js) && !/<\/style/i.test(css))
const html = read('index.html')
  .replace('<!-- Licence -->', () => '<!--\n' + read('LICENSE') + '-->')
  .replace("style-src 'self'", "style-src 'sha256-" + hash(css) + "'")
  .replace("script-src 'self'", "script-src 'sha256-" + hash(js) + "'")
  .replace('<link rel="stylesheet" href="./style.css">', () => '<style>' + css + '</style>')
  .replace('<script type="module" src="./demo.js"></script>', () => '<script type="module">' + js + '</script>')
assert(!html.includes('src="') && !html.includes('rel="stylesheet"'))
assert(html.includes(hash(js)) && html.includes(hash(css)) && html.includes('MIT License'))
process.stdout.write(html)
