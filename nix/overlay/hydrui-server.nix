{
  buildGoModule,
  hydrui-www,
}:
buildGoModule {
  name = "hydrui-server";
  version = (builtins.fromJSON (builtins.readFile ../../package.json)).version;
  src = ./../..;

  subPackages = [
    "cmd/hydrui-server"
  ];

  preBuild = ''
    cp ${hydrui-www}/share/hydrui/internal/webdata/*.pack ./internal/webdata
  '';

  vendorHash = "sha256-xkWoRW3DbhOCe9M183AIw0nTrfRLeeNP1m8CwHaQka0=";
}
