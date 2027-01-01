# Architecture

Tucana has two parts: a React client, and a Go server that embeds it. hydrus stays the only owner of the files, tags and notes.

```mermaid
graph LR
    browser["Web client<br/>web/hydrui-client"]
    server["Server<br/>cmd/hydrui-server"]
    hydrus["hydrus client API"]

    server -- "static files" --> browser
    browser -- "client-only mode" --> hydrus
    browser -- "server mode, session cookie" --> server
    server -- "server mode, API key" --> hydrus
```

## Layout

| Path                   | Role                                                                         |
| ---------------------- | ---------------------------------------------------------------------------- |
| `web/hydrui-client`    | the application: React 19, Zustand stores, Tailwind 4 + daisyUI 5, Vite       |
| `web/hydrui-util`      | shared code: streams, bcrypt, and the script that packs the client           |
| `web/hydrui-site`      | the website of the original project, not published by Tucana                  |
| `cmd/hydrui-server`    | entry point of the server, with a small configuration window on Windows      |
| `cmd/gen-license-data` | writes the page of third-party licenses                                      |
| `internal/server`      | HTTP server: static files, sessions, hydrus and language model proxies       |
| `internal/options`     | command line options and environment variables                               |
| `internal/pack`        | format of `client.pack`, the built client that the server embeds             |
| `deploy`, `nix`        | Docker Compose, Kubernetes, Helm and NixOS deployments, and their tests      |

## Inside the client

| Path in `web/hydrui-client/src` | Role                                                             |
| ------------------------------- | ---------------------------------------------------------------- |
| `api`                           | typed hydrus client API, and the in-memory server of `/?demo`    |
| `store`                         | Zustand stores, saved in the `localStorage` of the browser       |
| `components`                    | screens, panels, modals and widgets                              |
| `theme.css`, `index.css`        | themes, density and corners, and the daisyUI components in use   |
| `file`                          | viewers and renderers per file type: image, video, PDF, PSD, SWF |
| `utils/script`                  | the [expression language](./expressions.md)                      |
| `utils/autotag`, `workers`      | ONNX tagging models, run in the browser                          |
| `llm`                           | transcription through an OpenAI-compatible language model        |

## Names kept from Hydrui

The application is called Tucana, but these identifiers still say `hydrui` on purpose:

- **Saved data**: the `localStorage` keys, the `Hydrui Annotations` notes written in hydrus, and the folder where the server keeps its secret. Renaming them would lose what is already saved.
- **Configuration**: the `services.hydrui` NixOS module, the Kubernetes resource names and the keys of their secrets. Renaming them would break existing deployments.
- **Deprecated variables**: the server reads `TUCANA_*`, then falls back on the `HYDRUI_*` names of the original project until 2.0.
- **Code**: the Go module path and the folder names. Renaming them would turn every update from the original project into conflicts.
