# Tucana - A Hydrui fork

![Tucana icon: a faceted water drop with the head of a toucan](docs/assets/icon-192x192.webp)

A web interface for [the hydrus network](https://hydrusnetwork.github.io/hydrus/), a powerful media organizer.

> Tucana is a fork of **[Hydrui](https://github.com/hydrui/hydrui)**, created by [jchv](https://github.com/jchv) and the Hydrui contributors. They wrote most of the application. Tucana adapts its interface, tooling and features to my own needs, and is not affiliated with or endorsed by the original project.
>
> Tucana, the toucan, is a constellation next to Hydrus in the southern sky.

## Documentation

- [Getting started](docs/getting-started.md): connect Tucana to hydrus.
- [Self-hosting](docs/self-hosting.md): binaries, container image and options.
- [All pages](docs/README.md), including the architecture and troubleshooting.

## Stack

| Area    | Technology                                          |
| ------- | --------------------------------------------------- |
| Client  | React 19, TypeScript 7, Vite 7, Tailwind 4, daisyUI |
| Server  | Go, one binary that embeds the client               |
| Quality | Biome (lint + format), TypeScript, Vitest, golangci |

## Setup

Requires Node.js (version in `.nvmrc`), pnpm (version in `package.json`) and Go 1.26 or later.

```bash
git clone https://github.com/neuraaak/tucana.git
cd tucana
pnpm install --frozen-lockfile
pnpm dev
```

The client opens on `http://localhost:3000` and connects to the hydrus client API directly.

## Commands

| Command                | Effect                                                     |
| ---------------------- | ---------------------------------------------------------- |
| `pnpm dev`             | client development server                                  |
| `pnpm dev:site`        | website of the original project, development server        |
| `pnpm build`           | static client, in `dist/`                                  |
| `pnpm build:server`    | `hydrui-server` binary with the client embedded            |
| `pnpm build:site`      | that website, with the client under `/client/`, in `dist/` |
| `pnpm generate`        | generated Go files, license pages and embedded client      |
| `pnpm check`           | Biome lint + format, read only                             |
| `pnpm check:fix`       | applies the safe fixes                                     |
| `pnpm type-check`      | TypeScript, in every package                               |
| `pnpm test`            | Vitest unit tests                                          |
| `pnpm test:ci`         | the same, with coverage                                    |
| `pnpm go:lint`         | golangci-lint                                              |
| `pnpm go:format:check` | gofmt, without changing the files                          |
| `pnpm go:test`         | Go tests                                                   |
| `pnpm lint:license`    | checks that dependency licenses are allowed                |
| `pnpm deps:check`      | outdated dependencies                                      |
| `pnpm deps:update`     | interactive update                                         |
| `pnpm deps:audit`      | known vulnerabilities in runtime dependencies              |
| `pnpm go:audit`        | known vulnerabilities in the Go code that is used          |
| `pnpm go:license`      | licenses of the Go dependencies                            |

The Go commands need `internal/webdata/client.pack`, which `pnpm generate:pack` creates.

## Getting changes from the original project

GitHub no longer links this fork to the original repository, but its updates can still be merged by hand:

```bash
git remote add upstream https://github.com/hydrui/hydrui.git   # once
git fetch --no-tags upstream
git merge upstream/master
```

The code keeps the original formatting (2 spaces, double quotes), folder names and Go module path so that these merges stay small. If `package-lock.json` or `VERSION` conflicts, keep it deleted. Carry the dependency changes over to the `package.json` files, then run `pnpm install`.

## Releases

Write the new version in `package.json`, as `X.Y.Z`. Merging it to `main` tags and publishes it: see [`.github/workflows/README.md`](.github/workflows/README.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), and [SECURITY.md](SECURITY.md) to report a vulnerability. Open work is listed in [TODO.md](TODO.md).

## License

[ISC](LICENSE), like the original project. Copyright (c) 2025 the Hydrui developers.
