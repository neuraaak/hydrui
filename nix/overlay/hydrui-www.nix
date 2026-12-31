{
  stdenv,
  nodejs_26,
  pnpm_12,
  fetchPnpmDeps,
  pnpmConfigHook,
}:
let
  version = (builtins.fromJSON (builtins.readFile ../../package.json)).version;
in
stdenv.mkDerivation (finalAttrs: {
  pname = "hydrui-www";
  inherit version;
  src = ./../..;

  VITE_HYDRUI_VERSION = version;

  # Nixpkgs ships its own pnpm: use it instead of the exact version in
  # package.json, which pnpm would try to download inside the sandbox.
  pnpm_config_pm_on_fail = "ignore";
  pnpm_config_engine_strict = "false";

  nativeBuildInputs = [
    nodejs_26
    pnpm_12
    pnpmConfigHook
  ];

  pnpmDeps = fetchPnpmDeps {
    inherit (finalAttrs) pname version src;
    pnpm = pnpm_12;
    fetcherVersion = 4;
    pnpm_config_pm_on_fail = "ignore";
    pnpm_config_engine_strict = "false";
    hash = "sha256-/vtvwHAeEGT8Mo3pR0go6ZTsg8DBGRSX+1ZksTo2qq4=";
  };

  buildPhase = ''
    runHook preBuild
    pnpm generate:pack
    runHook postBuild
  '';

  installPhase = ''
    runHook preInstall
    mkdir -p $out/share/hydrui/internal/webdata
    cp internal/webdata/*.pack $out/share/hydrui/internal/webdata
    runHook postInstall
  '';
})
