# Hydrui (Neuraaak fork)

A web interface for [the hydrus network](https://hydrusnetwork.github.io/hydrus/), a powerful media organizer.

> This is a personal fork of **[hydrui/hydrui](https://github.com/hydrui/hydrui)**, created by [jchv](https://github.com/jchv) and the Hydrui contributors. They wrote the application. This fork only adapts the tooling and a few features to my own needs, and is not affiliated with or endorsed by the original project.
>
> Looking for Hydrui itself? Use the [original repository](https://github.com/hydrui/hydrui) and [hydrui.dev](https://hydrui.dev).

## Documentation

The [Hydrui documentation site](https://hydrui.dev/en/docs/) covers usage. It describes the original project, so it can differ from this fork.

## Stack

| Area      | Technology                                          |
| --------- | --------------------------------------------------- |
| Client    | React 19, TypeScript 7, Vite 7, Zustand             |
| Server    | Go, one binary that embeds the client               |
| Docs site | Eleventy                                            |
| Quality   | Biome (lint + format), TypeScript, Vitest, golangci |

## Setup

Requires Node.js (version in `.nvmrc`), pnpm (version in `package.json`) and Go 1.25 or later.

```bash
git clone https://github.com/neuraaak/hydrui.git
cd hydrui
pnpm install --frozen-lockfile
pnpm dev
```

The client opens on `http://localhost:3000` and connects to the hydrus client API directly.

## Commands

| Command             | Effect                                                          |
| ------------------- | --------------------------------------------------------------- |
| `pnpm dev`          | client development server                                       |
| `pnpm dev:site`     | documentation site development server                           |
| `pnpm build`        | static client, in `dist/`                                       |
| `pnpm build:server` | `hydrui-server` binary with the client embedded                 |
| `pnpm build:site`   | documentation site with the client under `/client/`, in `dist/` |
| `pnpm generate`     | generated Go files, license pages and embedded client           |
| `pnpm check`        | Biome lint + format, read only                                  |
| `pnpm check:fix`    | applies the safe fixes                                          |
| `pnpm type-check`   | TypeScript, in every package                                    |
| `pnpm test`         | Vitest unit tests                                               |
| `pnpm test:ci`      | the same, with coverage                                         |
| `pnpm go:lint`      | golangci-lint                                                   |
| `pnpm go:test`      | Go tests                                                        |
| `pnpm lint:license` | checks that dependency licenses are allowed                     |
| `pnpm deps:check`   | outdated dependencies                                           |
| `pnpm deps:update`  | interactive update                                              |
| `pnpm deps:audit`   | known vulnerabilities in runtime dependencies                   |

The Go commands need `internal/webdata/client.pack`, which `pnpm generate:pack` creates.

## Getting changes from the original project

```bash
git remote add upstream https://github.com/hydrui/hydrui.git   # once
git fetch --no-tags upstream
git merge upstream/master
```

The code keeps the original formatting (2 spaces, double quotes) so that these merges stay small. If `package-lock.json` conflicts, keep it deleted, carry the dependency changes over to the `package.json` files and run `pnpm install`.

## Releases

Write the new version in `VERSION`, as `<original version>-neuraaak.<n>`. Merging it to `master` tags and publishes it: see [`.github/workflows/README.md`](.github/workflows/README.md).

## License

[ISC](LICENSE), like the original project. Copyright (c) 2025 the Hydrui developers.
