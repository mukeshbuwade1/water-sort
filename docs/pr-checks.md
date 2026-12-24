# Pull request checks

[`.github/workflows/pr-checks.yml`](../.github/workflows/pr-checks.yml) runs on every pull request into
`main` and on every push to `main`. The repository is public, so GitHub Actions runs it for free with no
minute limit.

## What it runs

One job, **Lint, typecheck, format and test**, on Ubuntu with Node 26 and pnpm 12.21.0:

| Step       | Command                          |
| ---------- | -------------------------------- |
| Install    | `pnpm install --frozen-lockfile` |
| Lint       | `pnpm lint`                      |
| Typecheck  | `pnpm exec tsc --noEmit`         |
| Formatting | `pnpm format:check`              |
| Unit tests | `pnpm test --ci`                 |

The four checks after the install each run even when an earlier one fails, so one run reports every
problem. Run the same commands locally before pushing.

Not included:

- `pnpm test:rules`, the Firestore rules tests: they need the Firebase emulator (Java and the
  Firebase CLI). Add them later as a second job if the rules change often.
- Native builds: EAS builds them (see [play-store-release.md](play-store-release.md)).

The workflow uses no secrets. It installs the private game kit with the workflow's own `GITHUB_TOKEN`
and `packages: read`, which works once each kit package grants this repository read access (see
[game-kit.md](game-kit.md)). Pull requests from forks can't read the kit, so their install fails.

## Make the check required (one-time, on GitHub)

The workflow has to run once before GitHub lets you pick it, so open a pull request with it first.
Then:

1. On GitHub, open the repository's **Settings → Rules → Rulesets** and choose **New ruleset → New
   branch ruleset**.
2. Name it (for example "Protect main"), set **Enforcement status** to **Active**, and under **Target
   branches** add the default branch.
3. Turn on **Require a pull request before merging** and **Require status checks to pass**, then add
   the check **Lint, typecheck, format and test**.
4. Leave **Restrict deletions** and **Block force pushes** on, then save.

After this, GitHub blocks merging into `main` until the check passes, and pushing straight to `main`
(for example a branch merged locally) is rejected: merge through a pull request instead. If you add
yourself to the bypass list, you can still push or merge in an emergency.
