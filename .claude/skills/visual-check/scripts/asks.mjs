//
// Prints what the user wrote in this project's newest session: node asks.mjs
// [since] — since the last commit, or since a time (2027-01-01T10:00, the
// computer's own). SESSION: the session's file, if not the newest.
//
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'
const PROJECT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const SESSIONS = path.join(os.homedir(), '.claude/projects', PROJECT.replace(/[^a-zA-Z0-9]/g, '-'))
const IS_SAID = /"type":"(user|queued_command)"/
const since = process.argv[2] ? new Date(process.argv[2]) : lastCommit()
if (Number.isNaN(since.getTime())) throw new Error(`asks.mjs: no such time: ${process.argv[2]}`)
const file = process.env.SESSION || newest()
const SAME_WITHIN = 60000
const told = new Map()
process.stdout.write(`${file}\nsince ${since.toLocaleString()}\n\n`)
//
// Line by line: a long session's file is bigger than a string may be. One message may be written down twice at once (SAME_WITHIN ms); the same words later are another.
//
for await (const line of readline.createInterface({ input: fs.createReadStream(file) })) {
  const said = IS_SAID.test(line) ? read(line) : null
  if (!said || said.at < since || said.at - (told.get(said.text) ?? 0) < SAME_WITHIN) continue
  told.set(said.text, said.at)
  process.stdout.write(`[${said.at.toLocaleString()}] ${said.text}\n\n`)
}

function lastCommit() {
  return new Date(execFileSync('git', ['log', '-1', '--format=%cI'], { cwd: PROJECT, encoding: 'utf8' }).trim())
}
function newest() {
  const files = fs.readdirSync(SESSIONS).filter(name => name.endsWith('.jsonl')).map(name => path.join(SESSIONS, name))
  return files.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0]
}
//
// One line of the session: the user's words in it (null: none). One sent in the middle of the work is kept as an attachment.
//
function read(line) {
  let row
  try {
    row = JSON.parse(line)
  } catch {
    return null
  }
  const { type, attachment, message, timestamp, isMeta, isCompactSummary, isSidechain } = row
  if (isMeta || isCompactSummary || isSidechain) return null
  const isQueued = type === 'attachment' && attachment?.type === 'queued_command' && attachment.commandMode === 'prompt'
  const said = isQueued ? attachment.prompt : type === 'user' ? message?.content : null
  const text = wordsOf(said)
  return text && { at: new Date(timestamp), text }
}
function wordsOf(said) {
  const parts = typeof said === 'string' ? [said] : Array.isArray(said) ? said.filter(part => part.type === 'text').map(part => part.text) : []
  return parts.map(part => part.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').trim()).filter(part => part && !/^(<|\[Request interrupted|\[Image: )/.test(part)).join('\n')
}
