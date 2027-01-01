FROM docker.io/library/node:26-alpine AS webbuild
COPY . /work
WORKDIR /work
RUN npm install --global "$(node -p "require('./package.json').packageManager")" \
  && pnpm install --frozen-lockfile \
  && VITE_TUCANA_VERSION=$(node -p "require('./package.json').version") pnpm generate:pack

FROM docker.io/library/golang:1-alpine AS gobuild
COPY . /work
WORKDIR /work
COPY --from=webbuild /work/internal/webdata/*.pack /work/internal/webdata
RUN go build -ldflags "-X github.com/hydrui/hydrui/internal/options.defaultListenInternal=:5050" -o /hydrui-server ./cmd/hydrui-server

FROM scratch
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD ["/hydrui-server", "healthcheck", "http://localhost:5050/healthz?check_hydrus"]
COPY --from=gobuild /hydrui-server /hydrui-server
ENTRYPOINT ["/hydrui-server"]
