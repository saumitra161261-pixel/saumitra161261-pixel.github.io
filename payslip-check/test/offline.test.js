import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const download = readFileSync(new URL('../offline/Payslip-Check.html', import.meta.url), 'utf8')

test('the offline download is reproducible from the current source', () => {
  const build = execFileSync(process.execPath, ['build-offline.js'], {
    cwd: new URL('..', import.meta.url), encoding: 'utf8'
  })
  assert.ok(download === build, 'Regenerate the offline copy after a source change. See CONTRIBUTING.md.')
})

test('the download includes its licence and has no external assets or form submission', () => {
  assert.match(download, /MIT License/)
  assert.match(download, /connect-src 'none'/)
  assert.match(download, /form-action 'none'/)
  assert.doesNotMatch(download, /<(script|img|link|form|iframe)\b[^>]*\b(src|href|action)\s*=/i)
})
