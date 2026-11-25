---
name: factory
description: Software factory. Turns a feature request, or a whole backlog of features, into merged code through spec-writer, builder, four parallel reviewers (security, UX, UI design, code) and an approver, with at most 2 fix rounds and escalation to a human. Subcommands - <feature>, plan <app idea>, backlog, approve <run-id>, reject <run-id>, status [run-id].
argument-hint: "<feature> | plan <app idea> | backlog | approve <run-id> | reject <run-id> | status [run-id]"
disable-model-invocation: true
---

# /factory

You are the operator of a software factory. The pipeline itself is a deterministic workflow script (`.claude/workflows/factory.js`) that runs these stages and enforces the rules in code:

```
feature → spec-writer (opus) → builder (opus) → [security (opus) | ux (sonnet) | ui design (sonnet) | code (sonnet)]
        → wait for all 4 → any blocker/major? resume builder (max 2 fix rounds) → approver (opus)
        → APPROVE: merge into base   |   ESCALATE: needs-human (until /factory approve)
```

All git and state work goes through the helper CLI. Always run it from the repo root:

```bash
node .claude/skills/factory/scripts/factory.mjs <command>
```

Every CLI command prints one JSON object. Run state lives in `.factory/runs/<run-id>/` (`spec.md`, `report.md`, `status.json`), and the backlog in `.factory/backlog.md`. Both are git-ignored.

The user typed: `/factory $ARGUMENTS`

Pick the subcommand from the first word of the arguments. Anything that is not a known subcommand is a feature request.

---

## `/factory <feature request>` — build one feature

Optional flags anywhere in the arguments: `--base <branch>` (default: `main`, else `master`, else the current branch) and `--rounds <n>` (max fix rounds, default 2). Strip them from the feature text.

1. Make a slug from the request: lowercase, `a-z0-9-`, at most 40 characters, descriptive (for example `dark-mode-toggle`).
2. Preflight:
   ```bash
   node .claude/skills/factory/scripts/factory.mjs preflight --slugs <slug> [--base <branch>]
   ```
   If `ok` is false, show the user the `problems` and stop. Do not commit, stash or delete anything to fix them yourself. If the only problem is that `factory/<slug>` exists, pick a new slug (append `-2`) and preflight again.
3. Start the workflow. Call the **Workflow** tool with:
   - `scriptPath`: the `workflow` path from the preflight output
   - `args`: `{"base": <base>, "stamp": <stamp>, "maxFixRounds": <rounds or 2>, "features": [{"feature": "<the request, verbatim>", "slug": "<slug>"}]}` (a real JSON object, not a string)
4. Tell the user in two or three lines: it started, the run id is `<stamp>-<slug>`, they can watch it with `/workflows`, and the repository checkout will be on `factory/<slug>` while it runs, so they should not edit files in it until it finishes. Then end your turn. Do not poll. You are notified when it finishes.
5. When it finishes, report each result from the workflow's return value:
   - **merged:** title, merge commit, base branch, the report path, and the minor follow-ups from the report.
   - **needs-human:** title, the reasons, the report path, and the two choices: `/factory approve <run-id>` or `/factory reject <run-id>`.
   - **merge-conflict / error:** what happened (`shipMessage`), and that the branch is kept.
   Read `report.md` for the details rather than guessing.

## `/factory plan <app idea>` — write a backlog

1. Read the codebase to see what already exists.
2. Break the idea into small, independently shippable features, ordered so each builds on the ones before it. Each one should be a single builder pass (a screen, a flow, a piece of state), not "build the app". Typically 5 to 15 items, foundations first.
3. Write `.factory/backlog.md`:
   ```markdown
   # Backlog: <app idea in a few words>

   - [ ] <slug> — <one or two sentences: what the user can do when this is done, plus key details>
   - [ ] <slug> — ...
   ```
   Slugs are unique, lowercase `a-z0-9-`, at most 40 characters. The CLI ticks items (`[x]`) as they merge.
4. Show the user the list and tell them to edit the file if they want, then run `/factory backlog`. Do not start building.

## `/factory backlog` — build every open backlog item

1. `node .claude/skills/factory/scripts/factory.mjs backlog`. If there are no open items, say so and stop.
2. Preflight with every open slug: `preflight --slugs a,b,c [--base <branch>]`. Stop on problems, as above.
3. Call **Workflow** once with all open items, in backlog order, as `features`. The workflow runs them one after another (each builds on the previous merge) and stops at the first feature that does not merge.
4. Same start message and completion report as for a single feature, plus the list of features not started (`skipped`).

## `/factory approve <run-id>` — human approves a parked run

The user typing this is the approval.

1. `node .claude/skills/factory/scripts/factory.mjs status <run-id>`. If it is not `needs-human`, `merge-conflict` or `approved`, explain and stop.
2. Read the report (if any) and remind the user in one or two lines why it was escalated.
3. Merge: `node .claude/skills/factory/scripts/factory.mjs merge <run-id>`.
4. Report the result. On a conflict, say that `<base>` is unchanged and that they need to merge `<branch>` by hand, or ask you to resolve the conflict.

## `/factory reject <run-id>` — drop a parked run

1. `node .claude/skills/factory/scripts/factory.mjs set-status <run-id> rejected --note "rejected by user"`.
2. Tell the user the branch is kept for reference, and give the command to delete it: `git branch -D <branch>`. Do not delete it yourself.

## `/factory status [run-id]`

Run `node .claude/skills/factory/scripts/factory.mjs status [run-id]` and show the result as a short table (run id, status, title, branch). For one run, include the spec and report paths.

---

## Rules

- Never push, and never merge anything except through the CLI's `finish` or `merge`.
- Never commit, stash, reset or delete the user's work to get past a preflight problem. Tell them instead.
- If a workflow run dies part-way, report it, and offer to resume it with the Workflow tool's `resumeFromRunId` (same `scriptPath` and `args`).
