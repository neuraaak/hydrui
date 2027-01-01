# Agent guide

Tucana is a React client and a Go server for the hydrus network, a fork of [hydrui/hydrui](https://github.com/hydrui/hydrui). `docs/architecture.md` describes the code. The root `README.md` describes the stack, setup and commands. Where a page and the code disagree, the code is right: correct the page in the same change.

## Toolchain

- Use the Node version in `.nvmrc` and the pnpm version in `package.json`.
- Install dependencies with `pnpm install --frozen-lockfile`.
- Use Biome for formatting and linting, and TypeScript for type checks. Do not bring back npm, ESLint or Prettier.

## Local checks

Run checks that match the files changed:

```bash
pnpm check
pnpm type-check
pnpm test
pnpm go:lint
pnpm go:test
```

The Go checks need `internal/webdata/client.pack`: run `pnpm generate:pack` once.

## Project conventions

- Keep the diff with the original project small, so that its updates still merge. Do not reformat, rename or move original code without a reason.
- Style the client with Tailwind utilities and daisyUI components, in the `className` of the element. Do not add a CSS file per component. Use the color, radius and size names of `web/hydrui-client/src/theme.css`, which follow the theme, density and corners settings, rather than fixed values.
- The application is called Tucana. Keep the `hydrui` identifiers listed in `docs/architecture.md`: saved data, configuration and upstream merges depend on them.
- Links to the repository and its documentation come from `web/hydrui-client/src/constants/links.ts`.
- Keep the credit to the original project in `README.md` and in the About window, and leave the notice in `LICENSE` as it is.
- Lint rules set to `warn` in `biome.json` are the ones the original code already breaks. Follow them in new code.
- After a dependency change, run `pnpm deps:audit` and `pnpm generate:license`, and update `hash` in `nix/overlay/hydrui-www.nix`.
- Write commits, comments and documentation in English, with Conventional Commits subjects.
- Do not commit unless the user asks.

## CI and releases

`.github/workflows/README.md` documents the numbered workflow chain: `00-install-deps` primes the pnpm cache, `01-ci` is the quality gate, `02-tag-sync` gates version tags on CI, `03-publish` builds and publishes them in a separate run, and `07-weekly-audit` audits the dependencies every Monday. Follow that structure when changing workflows.
