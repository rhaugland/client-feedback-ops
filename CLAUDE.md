# CLAUDE.md

## Git Workflow — MANDATORY

**NEVER push directly to `master`.** All changes go through pull requests.

### For every change:

1. **Create a feature branch** from `master`:
   ```
   git checkout master && git pull
   git checkout -b <type>/<short-description>
   ```
   Branch name prefixes: `feat/`, `fix/`, `docs/`, `refactor/`, `chore/`

2. **Commit to the branch** — small, focused commits with clear messages.

3. **Push the branch and create a PR** via `gh pr create`. Always include:
   - A short title (under 70 chars)
   - A `## Summary` with bullet points
   - A `## Test plan` with checklist

4. **Never force-push to master, never commit to master, never merge locally.**
   Merging happens on GitHub (by the team reviewing the PR).

5. **After PR is created**, switch back to `master`:
   ```
   git checkout master
   ```

### Pre-flight checks before any git push:
- Confirm you are NOT on `master`: `git branch --show-current`
- If on `master`, STOP and create a branch first
- Run `pnpm build` from `packages/backend` to verify the build passes before pushing

## Project

- **Monorepo:** pnpm + Turborepo
- **Backend:** Next.js 14 (App Router), Prisma + PostgreSQL, Tailwind CSS
- **Widget:** Vite library build, served from `packages/backend/public/v1/widget.js`
- **Deploy:** Railway (backend service only — widget is bundled into backend)
