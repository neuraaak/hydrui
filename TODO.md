# TODO

Overview of open work. Each item gets an issue, with its scope and acceptance criteria, when the work starts.

## Independence from the original project

- [ ] Host the tagging models. The application still downloads them from `models.hydrui.dev`, and the settings link to the releases of `hydrui/hydrui`.
- [ ] Decide what becomes of `web/hydrui-site`, the website of the original project. `docs/` replaces its usage pages.
- [ ] Remove the receiving end of the old report service: `cmd/hydrui-api`, `cmd/read-report`, `cmd/gen-keys`, `internal/bugreport` and `internal/crypt`. Nothing calls it any more.

## Release and deployment

- [ ] In 2.0, remove the deprecated `HYDRUI_*` and `VITE_HYDRUI_VERSION` variables, and rename the keys of the Kubernetes secret.
- [ ] Publish the container image for `linux/arm64`. Only `linux/amd64` is built.

## Quality

- [ ] Clear the Biome warnings of the original code, then turn those rules into errors.
- [ ] Set coverage thresholds for the web tests.
