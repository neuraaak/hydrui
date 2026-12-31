# Self-hosting

Tucana is one binary, or one container image, that serves the web client.

## Choose a mode

- **Client-only mode** (default): the browser talks to the hydrus client API directly, with an API key that it keeps in its local storage. The server only hands out static files.
- **Server mode**: the server relays the hydrus client API and keeps the API key. You log in with a user name and a password. The [Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) also blocks requests from the page to other servers, and hydrus does not need to be reachable from outside.

The features are the same in both modes.

## Run the binary

Download the archive for your system from the [latest release](https://github.com/neuraaak/tucana/releases/latest) and extract it.

On Windows, open the application: an icon appears in the system tray, and a click on it opens the configuration.

On the other systems, run it from a terminal:

```shell
unzip tucana-linux-amd64.zip
chmod +x tucana-linux-amd64
./tucana-linux-amd64
```

Tucana is then at <http://localhost:8080>. For server mode, add the matching options:

```shell
./tucana-linux-amd64 -server-mode \
  -hydrus-url=http://localhost:45869 \
  -hydrus-api-key-file=./api-key \
  -htpasswd=./htpasswd.txt
```

> **Warning:** without `-htpasswd`, server mode accepts the user `admin` with the password `admin`.

## Create the password file

Use the `htpasswd` tool of the Apache HTTP server, with bcrypt hashes:

```shell
htpasswd -B -c htpasswd.txt alice   # new file
htpasswd -B htpasswd.txt bob        # one more user
```

## Run the container

```shell
docker run --rm -p 8080:8080 ghcr.io/neuraaak/tucana
```

Pass the options of the table below after the image name, or their environment variables with `-e`.

Ready-made manifests are in [`deploy/`](../deploy/README.md): Docker Compose, Kubernetes with Kustomize, and Helm. The repository is also a Nix flake with a NixOS module, `services.hydrui`, whose options are in [`nix/module.nix`](../nix/module.nix).

## Host the client as a static site

`pnpm build` writes the client in `dist/`. Any static file server can host it, in client-only mode. `netlify.toml` holds a suitable Content Security Policy.

## Check the health of the server

`-listen-internal` opens a second port, for monitoring only, with a `/healthz` endpoint. It answers 200 and `OK`, or a 5xx status with the error:

```console
$ ./tucana-linux-amd64 -listen :8080 -listen-internal :5050 &
$ curl http://localhost:5050/healthz
OK
```

In server mode, `/healthz?check_hydrus` also checks that hydrus answers and accepts the API key.

## Options

A command line flag takes precedence over its variable.

The `HYDRUI_` prefix of the original project is deprecated. Until version 2.0, the server still reads a `HYDRUI_` variable when its `TUCANA_` equivalent is unset or empty, and logs a warning. To migrate, replace the prefix: the rest of the name does not change.

| CLI Flag               | Env Var                  | Default   | Usage                                                                                                                                                                  |
| ---------------------- | ------------------------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `-listen`              | `TUCANA_LISTEN`          | `":8080"` | Listen address for HTTP (default ":8080")                                                                                                                              |
| `-listen-tls`          | `TUCANA_LISTEN_TLS`      | —         | Listen address for HTTPS (TLS)                                                                                                                                         |
| `-listen-internal`     | `TUCANA_LISTEN_INTERNAL` | —         | Internal listen address (metrics/healthcheck/etc.)                                                                                                                     |
| `-socket`              | `TUCANA_SOCKET`          | —         | Listen on UNIX domain socket for HTTP                                                                                                                                  |
| `-socket-tls`          | `TUCANA_SOCKET_TLS`      | —         | Listen on UNIX domain socket for HTTPS (TLS)                                                                                                                           |
| `-socket-internal`     | `TUCANA_SOCKET_INTERNAL` | —         | Internal UNIX domain socket (metrics/healthcheck/etc.)                                                                                                                 |
| `-tls-cert-file`       | `TUCANA_TLS_CERT_FILE`   | —         | TLS certificate file to use for TLS port (full chain, PEM-formatted)                                                                                                   |
| `-tls-key-file`        | `TUCANA_TLS_KEY_FILE`    | —         | TLS private key file to use for TLS port (PEM-formatted)                                                                                                               |
| `-secret`              | `TUCANA_SECRET`          | —         | String containing secret key for JWT token                                                                                                                             |
| `-secret-file`         | —                        | —         | Path to file containing secret key for JWT token                                                                                                                       |
| `-hydrus-url`          | `TUCANA_HYDRUS_URL`      | —         | Hydrus URL                                                                                                                                                             |
| `-secure`              | `TUCANA_SECURE`          | `true`    | Use secure cookies                                                                                                                                                     |
| `-hydrus-api-key`      | `TUCANA_HYDRUS_API_KEY`  | —         | String containing Hydrus API key                                                                                                                                       |
| `-hydrus-api-key-file` | —                        | —         | Path to file containing Hydrus API key                                                                                                                                 |
| `-llm-url`             | `TUCANA_LLM_URL`         | —         | OpenAI-compatible language model provider URL, excluding the `/v1` suffix (server mode only)                                                                           |
| `-llm-secure`          | `TUCANA_LLM_SECURE`      | `true`    | Enable validating the TLS certificate of the language model provider                                                                                                   |
| `-llm-api-key`         | `TUCANA_LLM_API_KEY`     | —         | Language model provider API key                                                                                                                                        |
| `-llm-api-key-file`    | —                        | —         | Path to a file containing the language model provider API key                                                                                                          |
| `-llm-model`           | `TUCANA_LLM_MODEL`       | —         | Model used for server-proxied language model requests                                                                                                                  |
| `-llm-name`            | `TUCANA_LLM_NAME`        | —         | Display name for the server-configured language model provider                                                                                                         |
| `-htpasswd`            | `TUCANA_HTPASSWD`        | —         | Path to htpasswd file for authentication                                                                                                                               |
| `-acme`                | `TUCANA_ACME`            | —         | Enable ACME, acquire TLS certificate. A certificate will be acquired using an HTTP-01 challenge. Requires a publicly-accessible domain connected to the Tucana server. |
| `-acme-email`          | `TUCANA_ACME_EMAIL`      | —         | E-mail address to use for ACME account.                                                                                                                                |
| `-acme-url`            | `TUCANA_ACME_URL`        | —         | URL to use for ACME endpoint (default `https://acme-v02.api.letsencrypt.org/directory`)                                                                                |
| `-acme-dir`            | `TUCANA_ACME_DIR`        | —         | Directory to store ACME credentials.                                                                                                                                   |
| `-acme-host-match`     | `TUCANA_ACME_HOST_MATCH` | —         | RE2-compatible regular expression pattern to match allowed hosts for ACME certs.                                                                                       |
| `-hydrus-secure`       | `TUCANA_HYDRUS_SECURE`   | —         | Enable validating the TLS certificate of the Hydrus server                                                                                                             |
| `-server-mode`         | `TUCANA_SERVER_MODE`     | —         | Enable or disable server mode; server mode proxies the Hydrus API and provides a login page                                                                            |
| `-no-auth`             | `TUCANA_NO_AUTH`         | —         | Disables authentication in server mode. Make sure you have appropriate security in front of the Tucana server!                                                         |
| `-nogui`               | `TUCANA_NOGUI`           | —         | Disable the GUI, if GUI support is available                                                                                                                           |
