# nas-media-player

A self-hosted media server meant to replace Jellyfin. It runs on a NAS, indexes the media library and streams it. Device clients (TV, mobile, desktop) come later, so the server's API must not assume the bundled web UI is its only consumer.

## Stack

- Backend: Go
- Frontend: web UI served by the backend. The framework hasn't been chosen yet; record the choice as an ADR in `docs/adr/` when it is made.
- Deployment: Docker container on the NAS.

## Quality bar

Read `CONSTRAINTS.md` before writing code. Do not weaken it to make a change pass.

## Commands

- `make check-fast`: floor guard, secrets, gofmt, go vet. Runs automatically after every edit (hook in `.claude/settings.json`).
- `make check-task`: check-fast, then `go build`, tests and changed-line coverage. Run it before calling a task done; a failure means the task isn't done.
- `make check-full`: check-task, then security scans and the Docker image build. Runs in CI (`.github/workflows/constraints.yml`).
- `make hooks`: run once per clone. Installs the pre-push hook that runs `make check-task`; CI can't block merges on this repo (private repo, free plan), so this hook is the merge gate. Never push with `--no-verify`.
- When CI fails, read only the failing step with `gh run view <run-id> --log-failed`, reproduce it locally with the matching `make` target, fix the code, and never weaken the check.

There's no build or run command yet. Whoever scaffolds the Go module or the web UI adds them here in the same change.

## Working rules

- **Issue before code.** Every change starts from a GitHub issue (see Issue tracker below) and references it in the commit and PR.
- **Test-first.** Write features and fixes red-green-refactor: a failing test first, then the code that passes it.
- **Ask before adding a dependency.** That covers Go modules, npm packages and base-image changes: name the package and why the standard library or existing deps won't do.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for grimfeld/nas-media-player, using the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
