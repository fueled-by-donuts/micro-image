#!/usr/bin/env bash
# Feeds sample commands through block-foreground-wait.sh exactly as the harness does, and checks
# each against its expected verdict. Run from the repo root.
HOOK=.claude/hooks/block-foreground-wait.sh

fail=0

check() {
  local expected="$1" label="$2" cmd="$3" background="${4:-false}"
  local actual
  if printf '%s' "$cmd" |
    jq -Rs --argjson background "$background" \
      '{tool_input:{command:.,run_in_background:$background}}' |
    bash "$HOOK" 2>/dev/null; then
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

echo "calls that only wait:"
check block 'sleep, then look' 'sleep 118; tail -1 job.log'
check block 'sleep on its own' 'sleep 30'
check block 'in minutes' 'sleep 2m && cat job.log'
check block 'with a unit' 'sleep 60s; ls'
check block 'after cd' 'cd /repo && sleep 60 && gh pr checks 12'
check block 'on its own line' $'sleep 45\ntail -1 job.log'
check block 'gh pr checks --watch' 'gh pr checks 12 --watch --interval 30 2>&1 | tail -3'
check block 'gh run watch, after cd' 'cd /repo; gh run watch 123 --exit-status > /dev/null'

echo
echo "calls that do something else:"
check allow 'short sleep' 'sleep 3; curl -s localhost:4000'
check allow 'sleep between two commands' 'npm start & sleep 30; curl -s localhost:4000'
check allow 'loop on a condition' 'until grep -q DONE job.log; do sleep 60; done'
check allow 'sleep in a script being written' $'cat > wait.sh <<\'E\'\nsleep 60\nE'
check allow 'gh run watch in a script being written' $'cat > ci.sh <<\'E\'\ngh run watch 1\nE'
check allow 'gh --watch in a comment body' $'gh pr comment 1 --body "Run this:\ngh pr checks 1 --watch"'
check allow 'a file whose name says watch' 'cat src/watch.ts'
check allow 'gh pr checks' 'gh pr checks 12'

echo
echo "the same waits in the background:"
check allow 'sleep' 'sleep 118; tail -1 job.log' true
check allow 'gh pr checks --watch' 'gh pr checks 12 --watch' true

echo
[ "$fail" -eq 0 ] && echo "ALL PASS" || echo "FAILURES ABOVE"
exit "$fail"
