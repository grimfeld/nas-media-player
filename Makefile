# Quality checks. CONSTRAINTS.md is the canonical source: these targets mirror its
# "Checked by" column, and if they drift, the file wins.
#
#   make check-fast   after every edit      (floor, secrets, gofmt, go vet)
#   make check-task   when a task is done   (check-fast + build + tests + changed-line coverage)
#   make check-full   in CI                 (check-task + security scans + container image build)

# Diff base: origin/main once pushed, local main before that.
BASE ?= $(shell git rev-parse -q --verify origin/main >/dev/null && echo origin/main || echo main)
COVERAGE_MIN ?= 80
SCRATCH ?= .cache/checks

HAS_GO := $(wildcard go.mod)
HAS_DOCKERFILE := $(wildcard Dockerfile)
# osv-scanner exits 128 when it finds no manifests, so only run it once one exists.
HAS_MANIFEST := $(wildcard go.mod package-lock.json pnpm-lock.yaml yarn.lock web/package-lock.json web/pnpm-lock.yaml)

.PHONY: build run hooks check-fast check-task check-full check-security floor secrets go-fast go-build go-test vulns sast image

# Build the server binary into bin/.
build:
	CGO_ENABLED=0 go build -o bin/server ./cmd/server

# Run the server (listens on NMP_ADDR, default :8080).
run:
	go run ./cmd/server

# Once per clone: run the versioned git hooks (pre-push runs check-task).
hooks:
	git config core.hooksPath .githooks

check-fast: floor secrets go-fast
check-task: check-fast go-build go-test
check-full: check-task check-security image
check-security: vulns sast

floor:
	node scripts/floor-guard.mjs --base $(BASE)

secrets:
	gitleaks dir . --redact --no-banner --log-level warn -v

go-fast:
ifneq ($(HAS_GO),)
	@unformatted="$$(gofmt -l .)"; if [ -n "$$unformatted" ]; then echo "gofmt: unformatted files:"; echo "$$unformatted"; exit 1; fi
	go vet ./...
else
	@echo "go-fast: no go.mod yet, no Go code to check"
endif

go-build:
ifneq ($(HAS_GO),)
	go build ./...
else
	@echo "go-build: no go.mod yet, nothing to build"
endif

go-test:
ifneq ($(HAS_GO),)
	@mkdir -p $(SCRATCH)
	go test -race -coverpkg=./... -coverprofile=$(SCRATCH)/coverage.out ./...
	node scripts/changed-coverage.mjs $(SCRATCH)/coverage.out --base $(BASE) --min $(COVERAGE_MIN)
else
	@echo "go-test: no go.mod yet, no Go code to test"
endif

vulns:
ifneq ($(HAS_MANIFEST),)
	osv-scanner scan source -r .
else
	@echo "vulns: no dependency manifest yet, nothing to scan"
endif

sast:
	@mkdir -p $(SCRATCH)
	semgrep scan --config p/default --config p/golang --metrics=off --strict --json --quiet . > $(SCRATCH)/semgrep.json && node scripts/quality-gate.mjs semgrep $(SCRATCH)/semgrep.json

image:
ifneq ($(HAS_DOCKERFILE),)
	docker build --pull -t nas-media-player:check .
else
	@echo "image: no Dockerfile yet, nothing to build"
endif
