import { test } from 'node:test'
import assert from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))

test('包名带自己的 scope', () => {
  assert.equal(pkg.name, '@mark/bot')
})

test('入口文件与挂载配置都在', () => {
  for (const f of [pkg.main, 'client.js', 'cordis.patch.yml', 'LICENSE', 'NOTICE']) {
    assert.ok(existsSync(join(ROOT, f)), '缺 ' + f)
  }
})

test('挂载行 id 是自己的，不会顶掉官方插件的行', () => {
  const patch = readFileSync(join(ROOT, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /id: mark-bot\b/)
  assert.match(patch, /id: mark-web-search-auto\b/)
  assert.doesNotMatch(patch, /^\s*- id: bot\s*$/m)
  assert.doesNotMatch(patch, /^\s*- id: web-search-auto\s*$/m)
})

test('client.js 能由 src/client 完整重建', () => {
  const order = JSON.parse(readFileSync(join(ROOT, 'src', 'client', '_order.json'), 'utf8'))
  const built = order.map((name) => readFileSync(join(ROOT, 'src', 'client', name), 'utf8')).join('')
  assert.equal(built, readFileSync(join(ROOT, 'client.js'), 'utf8'))
})
