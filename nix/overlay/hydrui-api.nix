{
  buildGoModule,
}:
buildGoModule {
  name = "hydrui-api";
  version = (builtins.fromJSON (builtins.readFile ../../package.json)).version;
  src = ./../..;

  subPackages = [
    "cmd/hydrui-api"
    "cmd/gen-keys"
  ];

  vendorHash = "sha256-xkWoRW3DbhOCe9M183AIw0nTrfRLeeNP1m8CwHaQka0=";
}
