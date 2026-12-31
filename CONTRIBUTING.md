# Contributing to Tucana

All contributors must open a **pull request** targeting `main`, including for documentation changes. Only the repository owner may commit or push directly to `main`.

Tucana is a fork of [Hydrui](https://github.com/hydrui/hydrui). A problem that also exists there is better reported to that project, so that both get the fix.

## Start a change

1. Check existing issues and pull requests for related work. For a large change, discuss it in an issue first.
2. Fork the repository if you need write access. In your clone, create a branch from the latest `main` and keep it focused on one change.
3. Install Node.js (version in `.nvmrc`), pnpm (version in `package.json`) and Go 1.26 or later, then run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm generate:pack   # once: the Go checks need the packed client
pnpm check
pnpm type-check
pnpm test
```

The pre-commit hooks are optional: [`.hooks/hooks-usage.md`](.hooks/hooks-usage.md) explains how to turn them on.

## Verify your change

- **User interface**: run `pnpm dev`. Without hydrus, <http://localhost:3000/?demo> opens a demo with sample files.
- **Server**: run `pnpm go:lint` and `pnpm go:test`.
- **Bug fix**: add a regression test.
- **Dependencies**: run `pnpm deps:audit` and `pnpm generate:license`, and update `hash` in `nix/overlay/hydrui-www.nix`.
- **Deployment**: `nix flake check` tests the Compose, Kubernetes and NixOS files. The CI runs it only before a release, so run it yourself after changing `deploy/` or `nix/`, or dispatch `02 · Tag Sync` on your branch.

[`docs/architecture.md`](docs/architecture.md) describes the code, and lists the `hydrui` identifiers that must keep their name.

## Open a pull request

Use English and [Conventional Commits](https://www.conventionalcommits.org/) for commit messages. The pull request template asks for the problem, the change, the steps to verify it and the checks you ran.

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

Follow [SECURITY.md](SECURITY.md) for private vulnerability reports. Remove API keys and personal data from logs and screenshots before sharing them.
