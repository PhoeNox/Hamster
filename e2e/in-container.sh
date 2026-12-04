#!/bin/sh
# Runs Playwright inside its official image, so screenshots render with the same fonts locally and in CI.
# Arguments go to `playwright test`, e.g. --update-snapshots to approve changed screenshots.
set -eu

version=$(node -p "require('./node_modules/@playwright/test/package.json').version")
# In a worktree node_modules links to the main checkout's; mounting its target at the same path lets the link resolve.
modules=$(realpath node_modules)

exec docker run --rm --init --ipc=host \
  --user "$(id -u):$(id -g)" \
  --env HOME=/tmp \
  --volume "$PWD:/work" \
  --volume "$modules:$modules" \
  --workdir /work \
  "mcr.microsoft.com/playwright:v$version-noble" \
  npx playwright test "$@"
