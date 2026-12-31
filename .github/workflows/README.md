# CI/CD Pipeline

Numbered reusable workflows, one responsibility each, numbered by dependency order.

```text
00-install-deps  ← primes the pnpm store cache (keyed on pnpm-lock.yaml)
01-ci            ← lint, types, audit, licenses, web and Go tests, build
02-tag-sync      ← orchestrator: CI gate → immutable vX.Y.Z tag + GitHub release
03-publish       ← binaries on the release, image on ghcr.io/neuraaak/hydrui
07-weekly-audit  ← dependency audit every Monday, outside the cascade
nix              ← flake checks, outside the chain
```

The chain follows the shared `00`–`07` architecture; this repo uses `00`–`03` and `07`. There is no `04-docs`: this fork does not host the documentation site.

Only `02-tag-sync` (push to `master`), `01-ci` and `nix` (pull requests), `07-weekly-audit` (schedule) and manual dispatches start a run. `nix` also runs on pushes to `master`.

## `01-ci` jobs

| Job          | Command                                             | Runs on        |
| ------------ | --------------------------------------------------- | -------------- |
| `quality`    | `pnpm check`                                        | Linux          |
| `type-check` | `pnpm type-check`                                   | Linux          |
| `security`   | `pnpm deps:audit`, `pnpm lint:license`              | Linux          |
| `test`       | `pnpm test:ci`                                      | Linux, Windows |
| `go`         | golangci-lint (Linux only), `go test ./...`         | Linux, Windows |
| `build`      | `pnpm build:server`, then checks generated Go files | Linux          |
| `result`     | Checks the result of the six jobs above             | Linux          |

`security` never gates the other jobs, but it counts in `result`: a known high advisory turns `CI result` red and blocks the tag until it is fixed. `07-weekly-audit` runs the same scan every Monday, to report a new advisory even when the code does not change.

**CI result** is the only status check to require in the branch rules of `master`. It fails if one of these jobs fails, is cancelled or is skipped. The `nix` workflow is separate and does not count in it.

## Release modes

`02-tag-sync` does **not** bump the version: a human writes it in `VERSION`.

| Context                              | `tag_action` | Result                                      |
| ------------------------------------ | ------------ | ------------------------------------------- |
| push to `master`, version is new     | `create`     | `vX.Y.Z` tag, GitHub release, `03-publish`  |
| push to `master`, tag already exists | `skip`       | nothing, warns if a feat or fix is waiting  |
| `workflow_dispatch` off `master`     | `preview`    | nothing                                     |
| pull request                         | —            | `01-ci` and `nix` only                      |

A tag is created once and never moved. Fork versions carry a `-neuraaak.<n>` suffix, so they never collide with the tags of the original project.

If `03-publish` fails, run it by hand with the existing tag.
