#!/usr/bin/env node
// Software factory helper CLI. Deterministic git + state operations used by the
// /factory skill and the factory workflow. Every command prints one JSON object.
//
//   preflight [--base <branch>] [--slugs a,b,c]   check the repo is ready, resolve base, mint a run stamp
//   finish <runId> --decision APPROVE|ESCALATE --branch <b> --base <b> [--slug s] [--title t] [--note n]
//   merge <runId>                                 merge a parked (needs-human / merge-conflict) run
//   set-status <runId> <status> [--note n]         e.g. rejected
//   status [runId]                                list runs, or show one
//   backlog                                       unchecked items in .factory/backlog.md

import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const GIT_ENV = { ...process.env, GIT_MERGE_AUTOEDIT: 'no', GIT_EDITOR: 'true', GIT_TERMINAL_PROMPT: '0' }

function out(obj, code = 0) {
  console.log(JSON.stringify(obj, null, 2))
  process.exit(code)
}
function fail(error, extra = {}) {
  out({ ok: false, error, ...extra }, 1)
}
function git(...a) {
  return execFileSync('git', a, { encoding: 'utf8', env: GIT_ENV, stdio: ['ignore', 'pipe', 'pipe'] }).trim()
}
function tryGit(...a) {
  const r = spawnSync('git', a, { encoding: 'utf8', env: GIT_ENV })
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() }
}

let ROOT
try {
  ROOT = git('rev-parse', '--show-toplevel')
} catch {
  fail('not inside a git repository')
}
process.chdir(ROOT)

const RUNS = path.join(ROOT, '.factory', 'runs')
const BACKLOG = path.join(ROOT, '.factory', 'backlog.md')
const SLUG = /^[a-z0-9][a-z0-9-]{0,47}$/
const RUN_ID = /^[0-9]{8}-[0-9]{6}-[a-z0-9][a-z0-9-]{0,47}$/
const MERGEABLE = new Set(['approved', 'needs-human', 'merge-conflict'])

// ---------------------------------------------------------------- args

function parse(argv) {
  const pos = []
  const flags = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith('--')) {
      const key = a.slice(2)
      const next = argv[i + 1]
      if (next === undefined || next.startsWith('--')) flags[key] = true
      else { flags[key] = next; i++ }
    } else pos.push(a)
  }
  return { pos, flags }
}

// ---------------------------------------------------------------- state

const branchExists = (b) => tryGit('rev-parse', '--verify', '--quiet', `refs/heads/${b}`).ok
const dirtyFiles = () => git('status', '--porcelain')
const currentBranch = () => tryGit('symbolic-ref', '--quiet', '--short', 'HEAD').out || '(detached)'

function stamp() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

function checkRunId(runId) {
  if (!runId || !RUN_ID.test(runId)) fail(`bad run id "${runId || ''}" (expected like 20261125-143000-my-feature)`)
  return runId
}
const runDir = (runId) => path.join(RUNS, runId)
const statusPath = (runId) => path.join(runDir(runId), 'status.json')

function readStatus(runId) {
  try {
    return JSON.parse(fs.readFileSync(statusPath(runId), 'utf8'))
  } catch {
    return null
  }
}
function writeStatus(runId, patch) {
  fs.mkdirSync(runDir(runId), { recursive: true })
  const next = { runId, ...(readStatus(runId) || {}), ...patch, updated: new Date().toISOString() }
  fs.writeFileSync(statusPath(runId), JSON.stringify(next, null, 2) + '\n')
  return next
}

function tickBacklog(slug) {
  if (!slug || !fs.existsSync(BACKLOG)) return false
  const esc = slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`^(\\s*-\\s*)\\[ \\](\\s+${esc})(?=\\s|$)`, 'm')
  const text = fs.readFileSync(BACKLOG, 'utf8')
  if (!re.test(text)) return false
  fs.writeFileSync(BACKLOG, text.replace(re, '$1[x]$2'))
  return true
}

// ---------------------------------------------------------------- merge

function merge(runId) {
  const s = readStatus(runId)
  if (!s || !s.branch || !s.base) fail(`no status for run ${runId}; nothing to merge`)
  if (!MERGEABLE.has(s.status)) fail(`run ${runId} is "${s.status}"; only approved, needs-human or merge-conflict runs can be merged`)
  if (!branchExists(s.branch)) fail(`branch ${s.branch} does not exist`)
  if (!branchExists(s.base)) fail(`base branch ${s.base} does not exist`)
  const dirty = dirtyFiles()
  if (dirty) fail('working tree is not clean; commit or stash first', { dirty: dirty.split('\n') })
  const ahead = Number(git('rev-list', '--count', `${s.base}..${s.branch}`))
  if (!ahead) fail(`branch ${s.branch} has no commits that are not already on ${s.base}`)

  const co = tryGit('checkout', '--quiet', s.base)
  if (!co.ok) fail(`could not check out ${s.base}`, { detail: co.err })
  const msg = `Merge ${s.branch}${s.title ? `: ${s.title}` : ''}\n\nSoftware factory run ${runId}.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  const m = tryGit('merge', '--no-ff', '-m', msg, s.branch)
  if (!m.ok) {
    tryGit('merge', '--abort')
    const st = writeStatus(runId, { status: 'merge-conflict', note: `merge into ${s.base} conflicted; aborted, ${s.base} unchanged` })
    return { ok: false, status: st.status, branch: s.branch, base: s.base, merge_commit: '', message: st.note, detail: (m.out + '\n' + m.err).trim().slice(0, 2000) }
  }
  const sha = git('rev-parse', '--short', 'HEAD')
  writeStatus(runId, { status: 'merged', merge_commit: sha, merged_at: new Date().toISOString() })
  const ticked = tickBacklog(s.slug)
  return { ok: true, status: 'merged', branch: s.branch, base: s.base, merge_commit: sha, backlog_ticked: ticked, message: `merged ${s.branch} into ${s.base} at ${sha}` }
}

// ---------------------------------------------------------------- commands

const { pos, flags } = parse(process.argv.slice(2))
const cmd = pos[0]

if (cmd === 'preflight') {
  const problems = []
  const warnings = []
  let base = typeof flags.base === 'string' ? flags.base : ''
  if (!base) base = ['main', 'master'].find(branchExists) || currentBranch()
  if (!branchExists(base)) problems.push(`base branch "${base}" does not exist`)

  const dirty = dirtyFiles()
  if (dirty) problems.push(`working tree is not clean (commit or stash first):\n${dirty}`)
  if (!tryGit('check-ignore', '-q', '.factory/runs/probe').ok) problems.push('.factory/ is not git-ignored; add ".factory/" to .gitignore and commit it')
  if (tryGit('rev-parse', '--verify', '--quiet', 'MERGE_HEAD').ok) problems.push('a merge is in progress')

  const slugs = typeof flags.slugs === 'string' ? flags.slugs.split(',').map((x) => x.trim()).filter(Boolean) : []
  const seen = new Set()
  for (const s of slugs) {
    if (!SLUG.test(s)) problems.push(`bad slug "${s}" (lowercase letters, digits and dashes, max 48)`)
    if (seen.has(s)) problems.push(`duplicate slug "${s}"`)
    seen.add(s)
    if (branchExists(`factory/${s}`)) problems.push(`branch factory/${s} already exists (pick another slug, or delete it)`)
  }

  for (const f of ['.claude/workflows/factory.js', '.claude/agents/factory-builder.md']) {
    if (!fs.existsSync(path.join(ROOT, f))) warnings.push(`missing ${f}`)
  }
  out({
    ok: problems.length === 0,
    repoRoot: ROOT,
    base,
    currentBranch: currentBranch(),
    stamp: stamp(),
    workflow: path.join(ROOT, '.claude/workflows/factory.js'),
    problems,
    warnings,
  }, problems.length ? 1 : 0)
}

if (cmd === 'finish') {
  const runId = checkRunId(pos[1])
  const decision = flags.decision
  const branch = flags.branch
  const base = flags.base
  if (decision !== 'APPROVE' && decision !== 'ESCALATE') fail('--decision must be APPROVE or ESCALATE')
  if (typeof branch !== 'string' || typeof base !== 'string') fail('--branch and --base are required')
  const common = {
    branch,
    base,
    slug: typeof flags.slug === 'string' ? flags.slug : undefined,
    title: typeof flags.title === 'string' ? flags.title : undefined,
    decision,
    note: typeof flags.note === 'string' ? flags.note : '',
  }

  if (decision === 'APPROVE') {
    writeStatus(runId, { ...common, status: 'approved' })
    out(merge(runId)) // exits 0 on conflict too: the conflict is a reported outcome, not a CLI failure
  }

  writeStatus(runId, { ...common, status: 'needs-human' })
  const dirty = dirtyFiles()
  let message = `parked for a human: ${branch} kept, not merged`
  if (dirty) message += `; working tree is dirty so ${currentBranch()} is still checked out`
  else if (branchExists(base)) {
    const co = tryGit('checkout', '--quiet', base)
    message += co.ok ? `; checked out ${base}` : `; could not check out ${base}: ${co.err}`
  }
  out({ ok: true, status: 'needs-human', branch, base, merge_commit: '', message })
}

if (cmd === 'merge') {
  const r = merge(checkRunId(pos[1]))
  out(r, r.ok ? 0 : 1)
}

if (cmd === 'set-status') {
  const runId = checkRunId(pos[1])
  const status = pos[2]
  if (!status || !/^[a-z-]+$/.test(status)) fail('usage: set-status <runId> <status> [--note text]')
  if (!readStatus(runId) && !fs.existsSync(runDir(runId))) fail(`unknown run ${runId}`)
  const patch = { status }
  if (typeof flags.note === 'string') patch.note = flags.note
  out({ ok: true, ...writeStatus(runId, patch) })
}

if (cmd === 'status') {
  if (pos[1]) {
    const runId = checkRunId(pos[1])
    const dir = runDir(runId)
    if (!fs.existsSync(dir)) fail(`unknown run ${runId}`)
    const s = readStatus(runId) || { runId, status: 'in-progress-or-interrupted' }
    const report = path.join(dir, 'report.md')
    const spec = path.join(dir, 'spec.md')
    out({
      ok: true,
      ...s,
      spec: fs.existsSync(spec) ? path.relative(ROOT, spec) : null,
      report: fs.existsSync(report) ? path.relative(ROOT, report) : null,
      branchExists: s.branch ? branchExists(s.branch) : false,
    })
  }
  const runs = fs.existsSync(RUNS)
    ? fs.readdirSync(RUNS).filter((d) => RUN_ID.test(d)).sort().map((d) => {
        const s = readStatus(d)
        return s
          ? { runId: d, status: s.status, title: s.title || '', branch: s.branch || '', base: s.base || '', note: s.note || '' }
          : { runId: d, status: 'in-progress-or-interrupted', title: '', branch: '', base: '', note: '' }
      })
    : []
  out({ ok: true, runs })
}

if (cmd === 'backlog') {
  if (!fs.existsSync(BACKLOG)) fail('no backlog yet; create one with /factory plan <app idea>')
  const items = []
  let done = 0
  for (const line of fs.readFileSync(BACKLOG, 'utf8').split('\n')) {
    if (/^\s*-\s*\[x\]/i.test(line)) { done++; continue }
    const m = line.match(/^\s*-\s*\[ \]\s+([a-z0-9][a-z0-9-]{0,47})\s+(?:—|--|-|:)\s+(.+?)\s*$/)
    if (m) items.push({ slug: m[1], feature: m[2] })
  }
  out({ ok: true, path: path.relative(ROOT, BACKLOG), done, items })
}

fail(`unknown command "${cmd || ''}"; use preflight | finish | merge | set-status | status | backlog`)
