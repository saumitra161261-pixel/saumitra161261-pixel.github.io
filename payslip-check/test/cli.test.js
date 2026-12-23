import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const run = input => spawnSync(process.execPath, ['cli.js'], {
  cwd: new URL('..', import.meta.url), input, encoding: 'utf8'
})
for (const [example, status, exit] of [
  ['balanced','match',0], ['discrepancy','mismatch',1], ['missing','incomplete',2]
]) {
  test('CLI accepts ' + example + '.json', () => {
    const result = run(readFileSync(new URL('../examples/' + example + '.json', import.meta.url)))
    assert.equal(result.status, exit)
    assert.equal(JSON.parse(result.stdout).status, status)
    assert.equal(result.stderr, '')
  })
}

test('CLI does not echo malformed input', () => {
  const result = run('{"secret":broken}')
  assert.equal(result.status, 2)
  assert.equal(result.stdout, '')
  assert.doesNotMatch(result.stderr, /secret/)
})

test('CLI rejects oversized documents', () => {
  const result = run(' '.repeat(1024 * 1024) + '{}')
  assert.equal(result.status, 2)
  assert.match(result.stderr, /1 MiB/)
})
