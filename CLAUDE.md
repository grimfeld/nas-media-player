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
- `make build`: builds the server binary to `bin/server`.
- `make run`: runs the server on `NMP_ADDR` (default `:8080`); check it with `curl localhost:8080/healthz`.
- `docker build -t nas-media-player .`, then `docker run --rm -p 8080:8080 nas-media-player`: builds and runs the container image (static binary on distroless, running as non-root).
- `make hooks`: run once per clone. Installs the pre-push hook that runs `make check-task`, so a failing change never leaves your machine. Never push with `--no-verify`.
- When CI fails, read only the failing step with `gh run view <run-id> --log-failed`, reproduce it locally with the matching `make` target, fix the code, and never weaken the check.

## Working rules

How work ships: `docs/agents/shipping.md`.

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
