#!/usr/bin/env bash
# One command to verify the site. Needs: node 18+, python3 + playwright (chromium), and `npm i` for axe-core.
set -u
cd "$(dirname "$0")/.."
fail=0
step() { echo; echo "== $1"; shift; "$@" || { echo "^^ FAILED: $*"; fail=1; }; }
step "generated files are current"  bash -c 'node tools/inject_ui.mjs && node tools/build_mock.mjs >/dev/null && node tools/build_sw.mjs && node tools/build_sitemap.mjs'
step "link check"                   node tools/check_links.mjs
step "precache list"                node tests/precache.test.mjs
step "progress / drill logic"       node tests/progress.test.mjs
step "mock engine"                  node tests/mock_engine.test.mjs
step "site smoke (all pages, 2 widths)" python3 -I tests/site_smoke.py "$PWD"
step "ui e2e (guides, drill, palette, offline PWA)" python3 -I tests/ui_e2e.py
step "mock e2e v1"                  python3 -I tests/mock_e2e.py "$PWD"
step "mock e2e v2 (incident, video, trend)" python3 -I tests/mock_v2_e2e.py
[ -d node_modules/axe-core ] && step "accessibility (axe, light+dark)" python3 -I tests/a11y.py || echo "(skipping axe: run npm i)"
echo; [ $fail = 0 ] && echo "ALL CHECKS PASSED" || echo "SOME CHECKS FAILED"
exit $fail
