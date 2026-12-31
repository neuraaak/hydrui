# Git hooks

Pre-commit checks are managed by [pre-commit](https://pre-commit.com/), configured in
`.pre-commit-config.yaml` at the project root. This folder only holds this page.

## Setup (run once per clone)

pre-commit is a Python tool, so `pnpm install` does not provide it. Install it with
[uv](https://docs.astral.sh/uv/) or pipx, then activate the hooks:

```bash
uv tool install pre-commit   # or: pipx install pre-commit
pnpm install --frozen-lockfile
pre-commit install
```

`pre-commit install` writes `.git/hooks/pre-commit`. If it refuses because
`core.hooksPath` is set, run `git config --unset core.hooksPath` first.

## What runs on each commit

| Hook                                     | Runs when the commit has | Action                                              |
| ---------------------------------------- | ------------------------ | --------------------------------------------------- |
| `trailing-whitespace`                    | any file except `.md`    | removes trailing spaces                             |
| `end-of-file-fixer`                      | any text file            | ends the file with a single newline                 |
| `check-yaml`, `check-json`, `check-toml` | a file of that type      | checks the syntax (`tsconfig*.json` is skipped)     |
| `check-merge-conflict`                   | any text file            | refuses leftover conflict markers                   |
| `check-added-large-files`                | a new file               | refuses files over 500 KB                           |
| `biome`                                  | JS, TS or JSON           | `pnpm check`: lint and format, on the whole project |
| `tsc`                                    | TypeScript               | `pnpm type-check`, on the whole project             |
| `gofmt`                                  | Go                       | formats the committed Go files                      |

The tests and the build are not part of the hooks: the CI runs them.

## When a commit is refused

- **A hook modified files** (the first two in the table, or `gofmt`): review with `git diff`, stage the
  files again and commit.
- **`biome` failed**: it only reports. Run `pnpm check:fix`, review, stage and commit.
- **`tsc` failed**: fix the type errors it lists.

## Run manually

```bash
pre-commit run --all-files          # every hook
pre-commit run biome --all-files    # one hook
```

## Update hook versions

```bash
pre-commit autoupdate
```

This only updates `pre-commit-hooks`. Biome and TypeScript follow `package.json`.
