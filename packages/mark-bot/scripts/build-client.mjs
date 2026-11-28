#!/usr/bin/env node
// 从 src/client/ 重建 client.js（浏览器那一半）。
//
//   node scripts/build-client.mjs           重建 client.js
//   node scripts/build-client.mjs --check   只比对，不一致退出 1
//
// client.js 是提交进来的产物，安装时不需要构建。这里保留一条能重跑的构建路径，
// 是为了改界面之后能把 client.js 重新生成出来，而不是留一个改了没用的死源码。
//
// 源码形态说明：src/client/ 是按模块边界切开的片段，共享一个作用域（互相直接用标识符，
// 没有 import/export 语句）。拼接顺序固定在 _order.json，改动某一片就是改那个模块。
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PLUGIN = dirname(dirname(fileURLToPath(import.meta.url)))
const SRC = join(PLUGIN, 'src', 'client')
const OUTPUT = join(PLUGIN, 'client.js')

function bundle() {
  const order = JSON.parse(readFileSync(join(SRC, '_order.json'), 'utf8'))
  return order.map((name) => readFileSync(join(SRC, name), 'utf8')).join('')
}

const next = bundle()

if (process.argv.includes('--check')) {
  let current = null
  try { current = readFileSync(OUTPUT, 'utf8') } catch { /* 缺文件按过期处理 */ }
  if (current !== next) {
    console.error('client.js 与 src/client 不一致：跑 `npm run build` 重建后提交')
    process.exit(1)
  }
  process.stdout.write('client.js 与 src/client 一致\n')
} else {
  let same = false
  try { same = readFileSync(OUTPUT, 'utf8') === next } catch { /* 缺文件就写 */ }
  if (!same) writeFileSync(OUTPUT, next)
  process.stdout.write(same ? 'client.js 无需改动\n' : `已重建 client.js（${next.length} 字节）\n`)
}
