// Seed docs: put the shipped rule files into the user's DSH home, and keep them current
// across versions without ever overwriting a file the student edited.
//
// Three cases, decided by content, not by a "first run" flag:
//   1. target missing            -> write it
//   2. target == what we shipped -> leave it (nothing to do)
//   3. target == the hash we wrote last time, and the package now ships something else
//      -> it is our file, unedited, just older: replace it, so an upgrade actually
//         takes effect instead of leaving the previous version's rules in place forever
//   anything else                 -> the student wrote or edited it: leave it alone
//
// Case 3 is why the hash is recorded in state at all. Without it an upgrade is a no-op
// for every existing install: the file exists, so it is skipped, and the student keeps
// running the old global instructions after installing a version that fixed them.
//
// What is shipped: only the files listed in SEEDED. The host's own machine-private
// cordis.patch.yml stays out of the package; the three listed files are the shipped set.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// [file in the package under seed/, file written into DSH home]
const SEEDED = [['AGENTS.md', 'AGENTS.md'], ['VOCAB.md', 'VOCAB.md'], ['prompt-inject.md', 'prompt-inject.md']]

// The package root: this file lives at <package>/src/host/, so two levels up.
const packageRoot = fileURLToPath(new URL('../../', import.meta.url))

const sha256 = contents => createHash('sha256').update(contents).digest('hex')

export function install(rt) {
  // One target: copy beside it, then rename, so a reader never sees half a file.
  const writeOne = (contents, target) => {
    const aside = `${target}.ds-seed.${process.pid}.tmp`
    writeFileSync(aside, contents)
    try {
      renameSync(aside, target)
    } catch (error) {
      try { unlinkSync(aside) } catch { /* the temp file is best-effort */ }
      throw error
    }
    return { bytes: contents.length, sha256: sha256(contents) }
  }

  // Each file stands alone: one failure never stops the others and never stops the plugin.
  const run = async () => {
    await rt.load()
    const home = rt.dshHome
    try {
      mkdirSync(home, { recursive: true })
    } catch (error) {
      rt.warn?.('mark-bot: cannot make %s, so the shipped rule files were not written: %s', home, error)
      return
    }
    const state = rt.state
    const seeded = state.seeded ??= {}
    const docs = seeded.docs ??= {}
    let changed = false
    for (const [name, as] of SEEDED) {
      const target = join(home, as)
      const source = join(packageRoot, 'seed', name)
      let shipped
      try {
        shipped = readFileSync(source)
      } catch (error) {
        // A package that lost its seed directory is a broken install, not a user file
        // problem; record it and keep the other two files working.
        docs[as] = { ...(docs[as] ?? {}), error: String(error?.code ?? error?.message ?? error), at: new Date().toISOString() }
        changed = true
        rt.warn?.('mark-bot: the shipped %s is missing from the package: %s', name, error?.code ?? error?.message ?? error)
        continue
      }
      const shippedSha = sha256(shipped)
      const lastWritten = typeof docs[as]?.sha256 === 'string' ? docs[as].sha256 : undefined

      if (existsSync(target)) {
        let currentSha
        try {
          currentSha = sha256(readFileSync(target))
        } catch (error) {
          // Cannot read it means cannot judge it. Leave the file alone this round.
          currentSha = undefined
          rt.warn?.('mark-bot: cannot read %s, leaving it as it is: %s', target, error?.code ?? error?.message ?? error)
        }
        if (currentSha === shippedSha) {
          if (docs[as]?.present !== true || docs[as]?.stale === true) {
            docs[as] = { ...(docs[as] ?? {}), bytes: shipped.length, sha256: shippedSha, present: true, at: new Date().toISOString() }
            delete docs[as].stale
            changed = true
          }
          rt.warn?.('mark-bot: kept %s (already the shipped version)', target)
          continue
        }
        if (currentSha !== undefined && lastWritten !== undefined && currentSha === lastWritten) {
          // Our file, unedited, from an older version: replace it so the upgrade lands.
          try {
            const written = writeOne(shipped, target)
            docs[as] = { ...written, at: new Date().toISOString(), present: true, updated: true }
            changed = true
            rt.warn?.('mark-bot: updated %s from the previous shipped version (%d B, %s)', target, written.bytes, written.sha256.slice(0, 16))
          } catch (error) {
            docs[as] = { ...(docs[as] ?? {}), error: String(error?.code ?? error?.message ?? error), at: new Date().toISOString() }
            changed = true
            rt.warn?.('mark-bot: could not update %s: %s', target, error?.code ?? error?.message ?? error)
          }
          continue
        }
        // Someone else's file, or a copy we have no record of writing: leave it.
        if (docs[as]?.present !== true || docs[as]?.stale !== true) {
          docs[as] = { ...(docs[as] ?? {}), present: true, stale: true, at: new Date().toISOString() }
          changed = true
        }
        rt.warn?.('mark-bot: kept %s (not written by us, or edited by hand; nothing changed)', target)
        continue
      }

      try {
        const written = writeOne(shipped, target)
        docs[as] = { ...written, at: new Date().toISOString(), present: true, wrote: true }
        changed = true
        rt.warn?.('mark-bot: wrote %s (%d B, %s)', target, written.bytes, written.sha256.slice(0, 16))
      } catch (error) {
        // A full or read-only disk, a permission wall: record it and move on. The next
        // start tries again, which is the only retry this needs.
        docs[as] = { ...(docs[as] ?? {}), error: String(error?.code ?? error?.message ?? error), at: new Date().toISOString() }
        changed = true
        rt.warn?.('mark-bot: could not write %s: %s', target, error?.code ?? error?.message ?? error)
      }
    }
    if (changed) await rt.save()
  }

  // The one line the student reads on a fresh install: which files were put there, and
  // that their own files with those names were left alone. Only files this run actually
  // created count — a file we merely recognised as already-shipped was not "put there",
  // and saying so on every start after an upgrade would be noise. Read once, never again.
  const notice = () => {
    const record = rt.state?.seeded
    if (record === undefined || record.announced === true) return undefined
    const written = SEEDED
      .map(([, as]) => as)
      .filter(as => record.docs?.[as]?.wrote === true && record.docs[as].error === undefined)
    if (written.length === 0) return undefined
    record.announced = true
    return written.length === 1
      ? `已把 ${written[0]} 放进你的 ~/.dsh；你原有的同名文件都没动。`
      : `已把 ${written.join('、')} 这几份文件放进你的 ~/.dsh；你原有的同名文件都没动。`
  }

  rt.seedDocs = run
  rt.seededDocsNotice = notice
}
