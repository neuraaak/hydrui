# CI/CD Pipeline

Numbered workflows, one responsibility each, numbered by dependency order. The chain follows the shared `00`–`07` architecture; this repo uses `00`–`03` and `07`.

```text
00-install-deps  ← primes the pnpm store cache (keyed on pnpm-lock.yaml)
01-ci            ← lint, types, audit, licenses, web and Go tests, build
02-tag-sync      ← CI gate and deployment tests → immutable vX.Y.Z tag + GitHub release → dispatches 03
03-publish       ← separate run: validates, then binaries and container image
07-weekly-audit  ← dependency audit every Monday, outside the cascade
```

There is no `04-docs`: the documentation is read on GitHub, in `docs/`.

Only `02-tag-sync` (push to `main`), `01-ci` (pull requests), `07-weekly-audit` (schedule) and manual dispatches start a run. `03-publish` is dispatched by `02`. `00-install-deps` is `workflow_call` only.

## `01-ci` jobs

| Job                | Command                                             | Gates |
| ------------------ | --------------------------------------------------- | ----- |
| `quality`          | Node.js pins, `pnpm check`                          | yes   |
| `type-check`       | `pnpm type-check`                                   | yes   |
| `security`         | `pnpm deps:audit`, `pnpm lint:license`              | yes   |
| `test`             | `pnpm test:ci`                                      | yes   |
| `test-informative` | `pnpm test:ci` on the next Node.js major            | no    |
| `go`               | golangci-lint (Linux only), `go test ./...`         | yes   |
| `build`            | `pnpm build:server`, then checks generated Go files | yes   |
| `result`           | every job above marked `yes`, as `CI result`        | yes   |

The other jobs never wait for `security`, but it counts in `result`: a known high advisory turns `CI result` red and blocks the tag until it is fixed. `07-weekly-audit` runs the same scan every Monday, to report a new advisory even when the code does not change.

**CI result** is the only status check to require in the branch rules of `main`. It fails if a blocking job fails, is cancelled or is skipped. The deployment files are tested by `02`, before a release.

## Test matrix

| Node.js    | Ubuntu      | Windows  |
| ---------- | ----------- | -------- |
| 24 (LTS)   | blocking    | blocking |
| 26 (LTS)   | blocking    | blocking |
| 27 (alpha) | informative | —        |

The Go tests run on Ubuntu and Windows too. Releases are built with the Node.js version of `.nvmrc`, so `engines.node` stays on `26.x` and the matrix turns the engine check off.

## Release modes

`02-tag-sync` does **not** bump the version: a human writes it in `package.json`, as `X.Y.Z`. Any other format fails the run.

| Context                            | `tag_action` | `02`                                       | `03`                      |
| ---------------------------------- | ------------ | ------------------------------------------ | ------------------------- |
| push to `main`, version is new     | `create`     | deployment tests, tag and GitHub release   | builds and publishes      |
| push to `main`, tag already exists | `skip`       | nothing, warns if a feat or fix is waiting | not dispatched            |
| `workflow_dispatch` off `main`     | `preview`    | deployment tests, no tag                   | builds, publishes nothing |
| pull request                       | —            | —                                          | —                         |

A tag is created once and never moved.

## Deployment tests

`02` runs the checks of `flake.nix` in three parallel jobs: Docker Compose, Kubernetes with Helm, and NixOS. They start virtual machines and take several minutes, so they run only when there is a version to release, or in a preview. They come before the tag: if one fails, nothing is tagged or published. Fix it on `main` and keep the same version.

To test a branch before merging it, dispatch `02` on it. A check added to `flake.nix` must also be added to the matrix of `02`.

## Separate publish run

A tag pushed by `GITHUB_TOKEN` starts no workflow, but `workflow_dispatch` does: `02` uses it to start `03` on the new tag, with the version and the commit that it validated. `03` refuses to publish from anything else than the version tag, and runs the checks and tests again before it builds.

A green `02` means that `03` was dispatched, not that the publication succeeded: look at the **03 · Publish** run.

If `03` fails, run it by hand from the **tag** `vX.Y.Z` with `tag_action=create`. It replaces the binaries and the image of that version. By default, a manual run is a `preview`: the binaries are kept for 7 days as an artifact of the run.
