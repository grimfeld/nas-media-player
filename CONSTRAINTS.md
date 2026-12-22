# Constraints

Last reviewed: 2026-12-13 by @grimfeld

This file is this project's quality bar. Any agent on any harness reads it before writing code. Checks fail closed: a failing check blocks the task, and a check that could not run (exit `2`) counts as a failure, never as a pass. `make` targets in the `Makefile` mirror the commands below; if they drift, this file wins.

Tightening the bar is a normal change. Loosening it (a lower number, a removed rule, a new exception, a new `.constraintsignore` line) goes in its own commit with the reason in the message, never in the commit of the change that was failing.

## Floor (always enforced)

Checked by `node scripts/floor-guard.mjs` on the diff against the merge base with `origin/main`.

- No new suppression comments: `//nolint`, `//lint:ignore`, `#nosec`, `nosemgrep`, `gitleaks:allow`, and the web UI's `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, coverage-ignore comments
- No unimplemented stubs: `panic("not implemented")`, `panic("TODO")`, an empty `if err != nil {}`, an empty `catch {}`, a `TODO` standing in for code
- No skipped or deleted tests: no new `t.Skip`, no deleted `_test.go` file, no assertion removed from a test that stays
- No secrets in source
- No weakening of this file to make a change pass

## Enforced with numbers

| Dimension | Rule | Checked by | Runs at | Why this number |
|-----------|------|-----------|---------|-----------------|
| Format | Zero unformatted Go files | `gofmt -l .` | every edit | gofmt is the only Go style; there is nothing to debate |
| Vet | Zero `go vet` findings | `go vet ./...` | every edit | Catches real bugs (printf args, copied locks) at no cost |
| Secrets | Zero findings | `gitleaks dir . --redact --no-banner` | every edit, CI | One leaked key is one too many. `--redact` keeps the value out of transcripts |
| Build | Every package compiles | `go build ./...` | task end, CI | Catches a broken `main` package that no test imports |
| Tests | Zero failures, race detector on | `go test -race -coverpkg=./... ./...` | task end, CI | A streaming server is concurrent; races are the bugs tests otherwise miss |
| Coverage | Changed lines ≥ 80% of statements covered | `node scripts/changed-coverage.mjs` on the profile from Tests | task end, CI | Forces a test for every change (you work test-first) while leaving room for `main()` wiring |
| Image | The Dockerfile builds | `docker build --pull .` | CI | The NAS runs the container, so an image that won't build is a release that can't ship |
| Security: deps | Zero known vulnerabilities the code calls, any severity | `osv-scanner scan source -r .` | CI | External vulnerability database. Go call analysis filters out vulnerabilities in code never called, so no severity cut-off is needed; uncalled ones are listed but don't block |
| Security: code | Nothing at high or above (semgrep `ERROR`) | `semgrep scan --config p/default --config p/golang` + `node scripts/quality-gate.mjs semgrep` | CI | External rules; the server parses file paths and network input |

## Time budgets

| Stage | Command | Budget |
|-------|---------|--------|
| Every edit | `make check-fast` | at most 5 seconds |
| Task end | `make check-task` | at most 90 seconds |
| CI | `make check-full` | no limit |

A check that outgrows its stage's budget moves to a later stage. It never gets deleted.

## Pending: enforced once the web UI is served

These have no URL to run against yet. The change that first serves the web UI installs the tools (after asking, per the dependency rule in `CLAUDE.md`), adds `check-a11y` and `check-perf` targets that run against `$PREVIEW_URL`, and moves these rows up into the enforced table.

| Dimension | Rule | Will be checked by | Why this number |
|-----------|------|--------------------|-----------------|
| Accessibility | Zero critical or serious violations | `axe "$PREVIEW_URL" --tags wcag2a,wcag2aa,wcag21aa` + `node scripts/quality-gate.mjs axe` | Moderate and minor findings are often debatable |
| Performance: LCP | at most 2500 ms | `lighthouse "$PREVIEW_URL" --output=json` | Core Web Vitals "good" threshold |
| Performance: CLS | at most 0.1 | `lighthouse "$PREVIEW_URL" --output=json` | Core Web Vitals "good" threshold |

## Measured, not yet enforced

| Metric | Today | Direction |
|--------|-------|-----------|
| Project coverage | 86.4% (2026-12-16, #3) | record the first value, then must not fall |

## Exceptions

Each exception has an owner and expires within 90 days.

| ID | Rule | Path | Reason | Owner | Expires |
|----|------|------|--------|-------|---------|
