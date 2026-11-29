import { test } from 'node:test'
import assert from 'node:assert'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { install } from '../src/host/seed-docs.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SEEDED = ['AGENTS.md', 'VOCAB.md', 'prompt-inject.md']
const sha = (buffer) => createHash('sha256').update(buffer).digest('hex')

// A stand-in for the plugin runtime: only what seed-docs touches.
function makeRt(home, state) {
  const rt = {
    load: async () => {},
    dshHome: home,
    state,
    save: async () => {},
    warn: () => {},
  }
  install(rt)
  return rt
}

async function seed(home, state) {
  const rt = makeRt(home, state)
  await rt.seedDocs()
}

function fresh() {
  const home = mkdtempSync(join(tmpdir(), 'mark-seed-'))
  return { home, state: {}, done: () => rmSync(home, { recursive: true, force: true }) }
}

test('全新安装把三份文件都写进去', async () => {
  const t = fresh()
  await seed(t.home, t.state)
  for (const f of SEEDED) assert.ok(existsSync(join(t.home, f)), '没写 ' + f)
  t.done()
})

test('已经是发货版本时不重写', async () => {
  const t = fresh()
  await seed(t.home, t.state)
  const before = readFileSync(join(t.home, 'AGENTS.md'), 'utf8')
  await seed(t.home, t.state)
  assert.equal(readFileSync(join(t.home, 'AGENTS.md'), 'utf8'), before)
  t.done()
})

// The case that made an upgrade a no-op for every existing install: the file is there,
// so the old "if it exists, skip" rule never replaced it with the fixed version.
test('我们写的旧版本、学员没改过 -> 升级时替换成新版', async () => {
  const t = fresh()
  await seed(t.home, t.state)
  const old = 'OLD SHIPPED AGENTS v0.1.0'
  writeFileSync(join(t.home, 'AGENTS.md'), old)
  t.state.seeded.docs['AGENTS.md'] = { sha256: sha(Buffer.from(old)), bytes: old.length, present: true }

  await seed(t.home, t.state)

  assert.notEqual(readFileSync(join(t.home, 'AGENTS.md'), 'utf8'), old)
  assert.equal(t.state.seeded.docs['AGENTS.md'].updated, true)
  t.done()
})

test('学员自己改过的文件绝不覆盖', async () => {
  const t = fresh()
  await seed(t.home, t.state)
  const mine = 'MY OWN RULES\n'
  writeFileSync(join(t.home, 'AGENTS.md'), mine)
  t.state.seeded.docs['AGENTS.md'] = { sha256: sha(Buffer.from('OLD SHIPPED AGENTS v0.1.0')), present: true }

  await seed(t.home, t.state)

  assert.equal(readFileSync(join(t.home, 'AGENTS.md'), 'utf8'), mine)
  t.done()
})

test('来历不明的同名文件保持原样', async () => {
  const t = fresh()
  writeFileSync(join(t.home, 'VOCAB.md'), 'SOMETHING I WROTE EARLIER')
  await seed(t.home, t.state)
  assert.equal(readFileSync(join(t.home, 'VOCAB.md'), 'utf8'), 'SOMETHING I WROTE EARLIER')
  t.done()
})

test('上一次的写入失败记录不会挡住这一次', async () => {
  const t = fresh()
  t.state.seeded = { docs: { 'AGENTS.md': { error: 'EACCES' } } }
  await seed(t.home, t.state)
  for (const f of SEEDED) assert.ok(existsSync(join(t.home, f)), '没补上 ' + f)
  assert.equal(t.state.seeded.docs['AGENTS.md'].error, undefined)
  t.done()
})

test('发货的种子文件里没有上游人格与行业限定', () => {
  for (const f of SEEDED) {
    const text = readFileSync(join(ROOT, 'seed', f), 'utf8')
    for (const word of ['主人', '代码审计', '资产测绘']) {
      assert.ok(!text.includes(word), `${f} 含「${word}」`)
    }
  }
})
