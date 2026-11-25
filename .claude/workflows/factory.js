export const meta = {
  name: 'factory',
  description: 'Software factory: spec, build, 4 parallel reviews with up to 2 fix rounds, then approve-and-merge or escalate to a human',
  whenToUse: 'Started by the /factory skill. args: {base, stamp, features: [{feature, slug}], maxFixRounds?}',
  phases: [
    { title: 'Spec', detail: 'spec-writer turns the request into a testable spec', model: 'opus' },
    { title: 'Build', detail: 'builder implements on factory/<slug>; resumed for fix rounds', model: 'opus' },
    { title: 'Review', detail: 'security (opus), ux, ui design, code (sonnet) in parallel; waits for all 4' },
    { title: 'Approve', detail: 'approver verifies and decides APPROVE or ESCALATE', model: 'opus' },
    { title: 'Ship', detail: 'merge to base, or park as needs-human', model: 'sonnet' },
  ],
}

// ---------------------------------------------------------------- config

const CLI = 'node .claude/skills/factory/scripts/factory.mjs'
const MAX_FIX_ROUNDS = Number.isInteger(args && args.maxFixRounds) ? args.maxFixRounds : 2
const BASE = args && args.base
const STAMP = args && args.stamp
const FEATURES = (args && Array.isArray(args.features)) ? args.features : []

const SAFE_REF = /^[A-Za-z0-9._\/-]+$/
const SAFE_SLUG = /^[a-z0-9][a-z0-9-]{0,47}$/
if (!BASE || !SAFE_REF.test(BASE)) throw new Error('factory: args.base must be a branch name')
if (!STAMP || !/^[0-9-]+$/.test(STAMP)) throw new Error('factory: args.stamp must look like 20261125-143000')
if (!FEATURES.length) throw new Error('factory: args.features must be a non-empty array of {feature, slug}')
for (const f of FEATURES) {
  if (!f || typeof f.feature !== 'string' || !f.feature.trim()) throw new Error('factory: every feature needs a "feature" description')
  if (!SAFE_SLUG.test(f.slug || '')) throw new Error(`factory: bad slug "${f.slug}" (lowercase letters, digits, dashes)`)
}

const REVIEWERS = [
  { key: 'security', role: 'factory-security-reviewer', model: 'opus' },
  { key: 'ux', role: 'factory-ux-reviewer', model: 'sonnet' },
  { key: 'ui', role: 'factory-ui-reviewer', model: 'sonnet' },
  { key: 'code', role: 'factory-code-reviewer', model: 'sonnet' },
]

// ---------------------------------------------------------------- schemas

const str = { type: 'string' }
const strList = { type: 'array', items: str }

const SPEC_SCHEMA = {
  type: 'object',
  properties: {
    title: str,
    summary: str,
    acceptance_criteria: strList,
    risk_flags: strList,
    spec_path: str,
  },
  required: ['title', 'summary', 'acceptance_criteria', 'risk_flags', 'spec_path'],
}

const BUILD_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: 'What you built or changed this round' },
    files_changed: strList,
    head_commit: { type: 'string', description: 'Short SHA of the branch head after your commit' },
    typecheck: { type: 'string', enum: ['pass', 'fail', 'not_run'] },
    lint: { type: 'string', enum: ['pass', 'fail', 'not_configured', 'not_run'] },
    responses: {
      type: 'array',
      description: 'One entry per blocking finding id you were given (empty in the first round)',
      items: {
        type: 'object',
        properties: {
          id: str,
          action: { type: 'string', enum: ['fixed', 'disputed'] },
          note: str,
        },
        required: ['id', 'action', 'note'],
      },
    },
    notes: { type: 'string', description: 'Anything the reviewers or approver should know' },
  },
  required: ['summary', 'files_changed', 'head_commit', 'typecheck', 'lint', 'responses', 'notes'],
}

const REVIEW_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['PASS', 'CHANGES'] },
    summary: str,
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          severity: { type: 'string', enum: ['blocker', 'major', 'minor'] },
          file: str,
          line: { type: 'integer' },
          issue: str,
          fix: str,
        },
        required: ['severity', 'file', 'line', 'issue', 'fix'],
      },
    },
  },
  required: ['verdict', 'summary', 'findings'],
}

const APPROVAL_SCHEMA = {
  type: 'object',
  properties: {
    decision: { type: 'string', enum: ['APPROVE', 'ESCALATE'] },
    reasons: strList,
    unmet_criteria: strList,
    report_path: str,
  },
  required: ['decision', 'reasons', 'unmet_criteria', 'report_path'],
}

const SHIP_SCHEMA = {
  type: 'object',
  properties: {
    status: { type: 'string', enum: ['merged', 'needs-human', 'merge-conflict', 'error'] },
    merge_commit: { type: 'string', description: 'Empty string if none' },
    message: { type: 'string', description: 'The command output message or error, verbatim' },
  },
  required: ['status', 'merge_commit', 'message'],
}

// ---------------------------------------------------------------- helpers

// Run a factory role. Uses the custom agent type from .claude/agents (which pins the
// model and tool limits); if that type is not registered yet, or the agent dies,
// retries once as a generic agent that reads the role file itself.
async function callRole(role, prompt, opts) {
  const full =
    `You are the \`${role}\` stage of a software factory. Your role instructions are in ` +
    `.claude/agents/${role}.md. If they are not already your system prompt, read that file first and follow it exactly.\n\n` +
    prompt
  let res = null
  try {
    res = await agent(full, { ...opts, agentType: role })
  } catch (e) {
    log(`${opts.label}: agent type ${role} unavailable (${String((e && e.message) || e).slice(0, 120)}), using a generic agent`)
  }
  if (res == null) {
    try {
      res = await agent(full, opts)
    } catch (e) {
      log(`${opts.label}: failed (${String((e && e.message) || e).slice(0, 120)})`)
      res = null
    }
  }
  return res
}

// Text that is safe inside a double-quoted shell argument.
const shellSafe = (s, max = 240) =>
  String(s || '').replace(/[^A-Za-z0-9 .,;:()\/_-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)

const BLOCKING = new Set(['blocker', 'major'])
const loc = (f) => (f.file ? `${f.file}${f.line ? `:${f.line}` : ''}` : 'general')
const fmtFinding = (f) => `- [${f.id}] (${f.severity}) ${loc(f)}: ${f.issue}\n  Suggested fix: ${f.fix}`

// Give every finding an id and split blocking from non-blocking. The gate counts
// blocker/major findings only, so minor notes can never cause a fix round.
function normalizeReview(r, res, round) {
  if (!res) return { key: r.key, missing: true, verdict: 'MISSING', summary: 'Reviewer did not report.', findings: [], blocking: [], minor: [] }
  const findings = (res.findings || []).map((f, i) => ({ ...f, id: `${r.key}-r${round + 1}-${i + 1}`, reviewer: r.key }))
  const blocking = findings.filter((f) => BLOCKING.has(f.severity))
  return { key: r.key, missing: false, verdict: blocking.length ? 'CHANGES' : 'PASS', summary: res.summary, findings, blocking, minor: findings.filter((f) => !BLOCKING.has(f.severity)) }
}

function reviewLine(reviews) {
  return reviews.map((r) => (r.missing ? `${r.key} MISSING` : r.blocking.length ? `${r.key} CHANGES(${r.blocking.length})` : `${r.key} PASS`)).join(', ')
}

// ---------------------------------------------------------------- prompts

function specPrompt(f, run) {
  return [
    'Feature request (verbatim from the user):',
    '"""',
    f.feature.trim(),
    '"""',
    '',
    `Run id: ${run.runId}`,
    `Write the spec to: ${run.runDir}/spec.md (create the directory).`,
    `The repository is checked out on the base branch \`${BASE}\`; read the code as it is now.`,
    `Return the structured result with spec_path "${run.runDir}/spec.md".`,
  ].join('\n')
}

function buildPrompt(run) {
  return [
    `Implement the spec at ${run.runDir}/spec.md. Feature slug: ${run.slug}.`,
    '',
    'Git setup, do this first:',
    `  git checkout ${BASE}`,
    `  git checkout -b ${run.branch}`,
    `If ${run.branch} already exists, stop: change nothing and explain in "notes".`,
    '',
    `When you finish: all work committed on ${run.branch}, working tree clean, ${run.branch} still checked out.`,
    `Never merge, push, or commit to ${BASE}. Return the structured result (responses: []).`,
  ].join('\n')
}

function fixPrompt(run, round, prevBuild, reviews) {
  const blocking = reviews.flatMap((r) => r.blocking)
  const minor = reviews.flatMap((r) => r.minor)
  return [
    `Fix round ${round} of ${MAX_FIX_ROUNDS}. You already implemented ${run.runDir}/spec.md on branch ${run.branch}.`,
    `It is checked out and your earlier commits are on it. The reviewers sent it back.`,
    '',
    'Your summary from the previous round:',
    prevBuild ? prevBuild.summary : '(not available)',
    '',
    `Blocking findings. Fix or dispute every one, and return one "responses" entry per id:`,
    ...blocking.map(fmtFinding),
    '',
    minor.length ? 'Non-blocking notes (fix only if cheap, safe and in scope):' : 'Non-blocking notes: none.',
    ...minor.map(fmtFinding),
    '',
    `Commit on ${run.branch} and leave the tree clean with ${run.branch} checked out. Do not expand scope.`,
  ].join('\n')
}

function reviewPrompt(r, run, round, build, prevReview, prevBuildResponses) {
  const lines = [
    `Review round ${round + 1} (${r.key} lane). Spec: ${run.runDir}/spec.md`,
    `Changes: branch ${run.branch} against base ${BASE}. Inspect with \`git diff ${BASE}...${run.branch}\` and \`git log ${BASE}..${run.branch}\`.`,
    `${run.branch} is checked out. Do not check out anything else or change any file.`,
    '',
    "Builder's report:",
    `- summary: ${build.summary}`,
    `- files: ${(build.files_changed || []).join(', ') || '(none listed)'}`,
    `- typecheck: ${build.typecheck}, lint: ${build.lint}`,
    build.notes ? `- notes: ${build.notes}` : '',
  ]
  if (prevReview && !prevReview.missing && prevReview.findings.length) {
    const resp = new Map((prevBuildResponses || []).map((x) => [x.id, x]))
    lines.push('', "Your findings from the previous round, with the builder's response:")
    for (const f of prevReview.findings) {
      const x = resp.get(f.id)
      lines.push(`${fmtFinding(f)}\n  Builder: ${x ? `${x.action}: ${x.note}` : BLOCKING.has(f.severity) ? 'no response' : '(non-blocking, may be unaddressed)'}`)
    }
    lines.push('', 'Re-check each of these, then review the whole diff again in your lane.')
  }
  lines.push('', 'Return the structured review.')
  return lines.filter((l) => l !== '').join('\n')
}

function approvePrompt(run, spec, build, reviews, rounds, gate) {
  const reviewBlock = reviews.map((r) => {
    const head = `### ${r.key}: ${r.missing ? 'MISSING' : r.verdict}\n${r.summary || ''}`
    const items = r.findings.map((f) => `- (${f.severity}) ${loc(f)}: ${f.issue}`)
    return [head, ...items].join('\n')
  }).join('\n\n')
  return [
    `Final gate for run ${run.runId}.`,
    `Spec: ${run.runDir}/spec.md`,
    `Spec risk flags: ${spec.risk_flags.length ? spec.risk_flags.join('; ') : 'none'}`,
    `Branch ${run.branch} against base ${BASE} (${run.branch} is checked out; do not change that).`,
    `Build rounds: ${rounds} (fix rounds used: ${rounds - 1} of ${MAX_FIX_ROUNDS}).`,
    '',
    "Builder's final report:",
    build ? `- summary: ${build.summary}\n- typecheck: ${build.typecheck}, lint: ${build.lint}\n- notes: ${build.notes || 'none'}` : '- builder did not report',
    '',
    'Final reviews:',
    reviewBlock || '(none)',
    '',
    gate.passed
      ? 'Review gate: PASSED. All four reviewers have no open blocker or major findings. Make your own independent decision.'
      : `Review gate: FAILED (${gate.reason}). Your decision must be ESCALATE. Write the report explaining what is outstanding.`,
    '',
    `Write the report to ${run.runDir}/report.md. Use run id ${run.runId} in the next-step commands.`,
    `Return the structured decision with report_path "${run.runDir}/report.md".`,
  ].join('\n')
}

function shipPrompt(cmd) {
  return [
    'Run exactly this one command from the repository root, then report its result.',
    'Do not run any other command, and do not try to fix anything if it fails.',
    '',
    cmd,
    '',
    'It prints a JSON object. Copy its "status", its "merge_commit" (empty string if absent) and its "message" (or "error") into your structured result.',
    'If it printed no JSON, use status "error" and put the raw output in message.',
  ].join('\n')
}

// ---------------------------------------------------------------- one feature

async function runFeature(f, n) {
  const run = {
    slug: f.slug,
    runId: `${STAMP}-${f.slug}`,
    runDir: `.factory/runs/${STAMP}-${f.slug}`,
    branch: `factory/${f.slug}`,
  }
  const tag = FEATURES.length > 1 ? `[${n + 1}/${FEATURES.length}] ${f.slug}` : f.slug
  log(`${tag}: starting on ${run.branch} (base ${BASE}, max ${MAX_FIX_ROUNDS} fix rounds)`)

  // Spec
  const spec = await callRole('factory-spec-writer', specPrompt(f, run), {
    label: `spec-writer: ${f.slug}`, phase: 'Spec', model: 'opus', schema: SPEC_SCHEMA,
  })
  if (!spec) return ship(run, tag, { decision: 'ESCALATE', reasons: ['spec-writer failed to produce a spec'], title: f.slug }, 0)
  log(`${tag}: spec "${spec.title}" with ${spec.acceptance_criteria.length} acceptance criteria${spec.risk_flags.length ? `, risk flags: ${spec.risk_flags.join('; ')}` : ''}`)

  // Build -> review loop
  let build = null
  let reviews = []
  let rounds = 0
  let gate = { passed: false, reason: 'not reviewed' }
  for (let round = 0; round <= MAX_FIX_ROUNDS; round++) {
    const prevReviews = reviews
    const prevBuild = build
    build = await callRole('factory-builder', round === 0 ? buildPrompt(run) : fixPrompt(run, round, prevBuild, prevReviews), {
      label: round === 0 ? `builder: ${f.slug}` : `builder: ${f.slug} fix ${round}`, phase: 'Build', model: 'opus', schema: BUILD_SCHEMA,
    })
    rounds = round + 1
    if (!build) {
      gate = { passed: false, reason: `builder failed to report in build round ${rounds}` }
      break
    }

    // WAIT FOR ALL 4 reviews (barrier)
    const results = await parallel(REVIEWERS.map((r) => () => {
      const prev = prevReviews.find((p) => p.key === r.key)
      return callRole(r.role, reviewPrompt(r, run, round, build, prev, round > 0 ? build.responses : []), {
        label: `${r.key} review: ${f.slug} r${round + 1}`, phase: 'Review', model: r.model, schema: REVIEW_SCHEMA,
      })
    }))
    reviews = REVIEWERS.map((r, i) => normalizeReview(r, results[i], round))
    log(`${tag}: review round ${round + 1}: ${reviewLine(reviews)}`)

    const blocking = reviews.flatMap((r) => r.blocking)
    const missing = reviews.filter((r) => r.missing).map((r) => r.key)
    if (!blocking.length && !missing.length) { gate = { passed: true, reason: '' }; break }
    if (!blocking.length) { gate = { passed: false, reason: `reviewer(s) failed to report: ${missing.join(', ')}` }; break }
    gate = { passed: false, reason: `${blocking.length} blocker/major finding(s) still open after ${round} fix round(s)` }
    if (round < MAX_FIX_ROUNDS) log(`${tag}: ${blocking.length} blocking finding(s), resuming builder (fix round ${round + 1} of ${MAX_FIX_ROUNDS})`)
  }

  // Approve
  const approval = await callRole('factory-approver', approvePrompt(run, spec, build, reviews, rounds, gate), {
    label: `approver: ${f.slug}`, phase: 'Approve', model: 'opus', schema: APPROVAL_SCHEMA,
  })
  let decision = approval ? approval.decision : 'ESCALATE'
  let reasons = approval ? approval.reasons : ['approver failed to report']
  if (!gate.passed && decision === 'APPROVE') {
    decision = 'ESCALATE'
    reasons = [`review gate failed: ${gate.reason}`, ...reasons]
  }
  if (!gate.passed && !reasons.some((x) => x.includes(gate.reason))) reasons = [`review gate failed: ${gate.reason}`, ...reasons]
  log(`${tag}: approver says ${decision}${reasons.length ? `: ${reasons[0]}` : ''}`)

  return ship(run, tag, { decision, reasons, title: spec.title, unmet: approval ? approval.unmet_criteria : [] }, rounds, reviews)
}

// Merge to base, or park as needs-human. The helper CLI does the git work.
async function ship(run, tag, d, rounds, reviews = []) {
  const cmd = `${CLI} finish ${run.runId} --decision ${d.decision} --branch ${run.branch} --base ${BASE} --slug ${run.slug} --title "${shellSafe(d.title, 120)}" --note "${shellSafe(d.reasons.join('; '))}"`
  const res = await agent(shipPrompt(cmd), {
    label: `ship: ${run.slug} (${d.decision === 'APPROVE' ? 'merge' : 'needs-human'})`, phase: 'Ship', model: 'sonnet', effort: 'low', schema: SHIP_SCHEMA,
  })
  const status = res ? res.status : 'error'
  log(`${tag}: ${status}${res && res.merge_commit ? ` (${res.merge_commit})` : ''}${status !== 'merged' && res ? `: ${res.message}` : ''}`)
  return {
    slug: run.slug,
    runId: run.runId,
    branch: run.branch,
    title: d.title,
    decision: d.decision,
    status,
    reasons: d.reasons,
    unmetCriteria: d.unmet || [],
    buildRounds: rounds,
    finalReviews: reviewLine(reviews),
    report: `${run.runDir}/report.md`,
    mergeCommit: res ? res.merge_commit : '',
    shipMessage: res ? res.message : 'ship step failed to report',
  }
}

// ---------------------------------------------------------------- main

// Features run one after another: each builds on the previous merge. The run stops
// at the first feature that does not merge, so later features never build on a gap.
const results = []
let skipped = []
for (let i = 0; i < FEATURES.length; i++) {
  const r = await runFeature(FEATURES[i], i)
  results.push(r)
  if (r.status !== 'merged') {
    skipped = FEATURES.slice(i + 1).map((f) => f.slug)
    if (skipped.length) log(`Stopping: ${r.slug} is ${r.status}. Not started: ${skipped.join(', ')}`)
    break
  }
}

return { base: BASE, maxFixRounds: MAX_FIX_ROUNDS, results, skipped }
