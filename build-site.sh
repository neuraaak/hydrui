#!/bin/sh
set -e
export VITE_HYDRUI_VERSION=$(cat VERSION)
rm -rf dist && mkdir -p dist
pnpm --filter hydrui-site build
pnpm --filter hydrui-client build:subdir
cp -R web/hydrui-site/dist .
cp -R web/hydrui-client/dist ./dist/client
echo "/ /en/ 302" > dist/_redirects
