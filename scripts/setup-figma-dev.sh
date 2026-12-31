#!/usr/bin/env bash
set -eu
: "${NEXTBASE_FIGMA_PLUGIN_PATH:?Set the absolute path to the local Content API adapter entry point}"
test -f "$NEXTBASE_FIGMA_PLUGIN_PATH"
echo "Run NEXTBASE_DATABASE=content-api pnpm test:int _community with the path exported."
