#!/usr/bin/env bash
# Feeds sample commands through block-direct-tools.sh exactly as the harness does, and checks each
# against its expected verdict. Run from the repo root.
HOOK=.claude/hooks/block-direct-tools.sh

fail=0

check() {
  local expected="$1" label="$2" cmd="$3"
  local actual
  if printf '%s' "$cmd" | jq -Rs '{tool_input:{command:.}}' | bash "$HOOK" 2>/dev/null; then
    actual="allow"
  else
    actual="block"
  fi

  if [ "$actual" = "$expected" ]; then
    printf '  ok   %-8s %s\n' "$actual" "$label"
  else
    printf '  FAIL want=%s got=%s  %s\n' "$expected" "$actual" "$label"
    fail=1
  fi
}

echo "a tool the shell would run:"
check block 'bare' 'vitest run'
check block 'through npx' 'npx oxfmt --check .'
check block 'after cd' 'cd apps/docs && npx tsc --noEmit'
check block 'in a pipe' 'git diff --name-only | npx oxlint'
check block 'on a later line' $'git status\nnpx vitest run src/a.test.ts 2>&1'
check block 'after a heredoc closes' $'cat > a.txt <<\'E\'\nsome text\nE\nnpx turbo run build'
check block 'on the line that opens a heredoc' $'cat <<E && npx vitest run\ntext\nE'
check block 'after an apostrophe in a comment' $'# don\'t skip this\nnpx vitest run'
check block 'after a continued line' $'cd apps/docs && \\\n  npx vitest run'
check block 'continued after npx' $'npx \\\n  vitest run'
check block 'after a here-string' $'cat <<<EOF\nnpx vitest run'

echo
echo "text the shell does not run:"
check allow 'script written to a file' $'cat > ci.sh <<\'E\'\nnpm ci\nnpx turbo run build\nE'
check allow 'script sent to another machine' $'ssh host bash -s <<E\ncd /repo && npx vitest run 2>&1\nE'
check allow 'two heredocs' $'cat > a <<\'A\'\nnpx tsc\nA\ncat > b <<\'B\'\nnpx vitest\nB'
check allow 'indented terminator' $'cat <<-E\n\tnpx tsc\n\tE'
check allow 'pattern in single quotes' $'grep -E \'eslint|oxlint|vitest\' package.json'
check allow 'message in double quotes' $'git commit -m "test: move to vitest;\nvitest runs faster"'
check allow 'comment' $'# vitest; oxfmt\nls'
check allow 'argument on a continued line' $'grep -rn \\\nvitest package.json'
check allow 'npm script' 'npm run test && npm run lint'

echo
[ "$fail" -eq 0 ] && echo "ALL PASS" || echo "FAILURES ABOVE"
exit "$fail"
