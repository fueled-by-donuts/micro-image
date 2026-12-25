#!/usr/bin/env bash
# Feeds sample commands through guard-bash.sh exactly as the harness does, and
# checks each against its expected verdict. Run from the repo root.
HOOK=.claude/hooks/guard-bash.sh

fail=0

check() {
  local expected="$1" cmd="$2"
  local out actual
  out=$(printf '%s' "$cmd" | jq -R '{tool_input:{command:.}}' | bash "$HOOK" 2>&1)
  if [ $? -eq 0 ]; then actual="allow"; else actual="block"; fi

  if [ "$actual" = "$expected" ]; then
    printf '  ok   %-8s %s\n' "$actual" "$cmd"
  else
    printf '  FAIL want=%s got=%s  %s\n      -> %s\n' "$expected" "$actual" "$cmd" "$out"
    fail=1
  fi
}

echo "must be ALLOWED (leased push of a feature branch):"
check allow 'git push --force-with-lease --force-if-includes'
check allow 'git push --force-with-lease --force-if-includes origin my-feature'
check allow 'git push -u origin HEAD'
check allow 'git push origin main'

echo
echo "must be BLOCKED (bare force, any target):"
check block 'git push --force'
check block 'git push -f origin my-feature'
check block 'git push --force origin my-feature'

echo
echo "must be BLOCKED (leased, but aimed at a base branch):"
check block 'git push --force-with-lease origin main'
check block 'git push --force-with-lease --force-if-includes origin main'
check block 'git push --force-with-lease origin HEAD:main'
check block 'git push --force-with-lease origin master'
check block 'git push --force-with-lease upstream staging'

echo
echo "prose that merely mentions a force-push is not one:"
# This is not hypothetical. The commit that added the base-branch check was itself
# blocked by it: the message quoted the deny glob and mentioned main, and the hook
# matches raw command text.
check allow 'git commit -m "settings still denies Bash(git push --force*), which also blocks the leased form on main"'
check allow 'echo "run git push --force-with-lease origin main to publish" > notes.txt'

echo
echo "a real push is still caught when it follows a separator:"
check block 'npm run build && git push --force-with-lease origin main'
check block 'npm run build; git push --force'

echo
echo "rm -rf of an absolute path or a dot folder:"
check block 'rm -rf /'
check block 'rm -rf ~/Projects/some-repo'
check block 'rm -rf .'
check block 'rm -rf .git'
check block 'rm -rf ./{dist,.git}'
check block 'rm -rf ./$DIR/*'
check block 'rm -rf .claude/worktrees'
check block 'cd ~ && rm -rf ./Projects'
check block 'rm -rf /usr/local/var/some-database'
check block 'rm -rf /tmp'
check block 'rm -rf /tmp/'
check block 'rm -rf /tmp/*'
check block 'rm -rf /tmp/$NAME'
check block 'rm -rf /tmp/a/../..'
check block 'rm -rf /tmp/a /'
check block 'rm -rf /tmp/link/'
check block 'rm -rf /tmp/link/sub'
check block 'rm -rf /tmp/a 2>&1 /'
check block 'rm -rf /tmp/a-$(date +%s) ~/Projects'
check block 'rm -rf /tmp/claude-501'
check block 'rm -rf /tmp/a && rm -rf /'
check block 'rm -rf /var/lib/apt/lists/* /'
check block 'rm -rf /var/lib/apt'

echo
echo "without perl, everything the exceptions free is refused again:"
fake=$(mktemp -d)
echo 'exit 1' > "$fake/perl" && chmod +x "$fake/perl"
PATH=$fake:$PATH check block 'rm -rf /'
PATH=$fake:$PATH check block 'git reset --hard'
PATH=$fake:$PATH check block 'rm -rf /tmp/bench-1'
echo 'exit 0' > "$fake/perl"
PATH=$fake:$PATH check block 'rm -rf /'
rm -r "$fake"

echo
echo "the two exact exceptions:"
check allow 'RUN apt-get update && rm -rf /var/lib/apt/lists/*'
check allow $'RUN rm -rf /var/lib/apt/lists/*\nCOPY . .'
check allow 'rm -rf /tmp/bench-1'
check allow 'rm -rf /tmp/bench.d; mkdir -p /tmp/bench.d'

echo
echo "a commit is judged by the branch it lands on:"
repos=$(mktemp -d)
trap 'rm -r "$repos"' EXIT
for branch in main feature; do
  git init -q -b "$branch" "$repos/$branch"
  mkdir -p "$repos/$branch/a/b"
  git -C "$repos/$branch" -c user.name=t -c user.email=t@t commit -q --allow-empty -m start
done
hook="$PWD/$HOOK"
# check_in <branch the session sits on> <verdict> <command>
check_in() { cd "$repos/$1" && HOOK="$hook" check "$2" "$3"; }

check_in feature allow 'git commit -m x'
check_in feature allow "cd $repos/main && git log --grep 'git commit'"
check_in main block 'git commit -m x'
check_in main block 'cd a/b && npm run build && cd ../.. && git commit -m x'
check_in main block "(cd $repos/feature && npm test) && git commit -m x"
check_in main block "cd $repos/feature && git commit -m a; cd $repos/main && git commit -m b"
check_in main block "cd $repos/feature && git commit -m a && cd - && git commit -m b"
check_in main block "cd $repos/feature && git checkout main && git commit -m x"
check_in main block "cd $repos/feature && git add -A && git -C $repos/main commit -m x; git commit -m x"
check_in main block "cd $repos/missing; git commit -m x"
check_in main block $'cat > a.sh <<E\ncd /tmp\nE\ngit commit -m x'
check_in main block "git  commit -m x && cd $repos/feature"
check_in main block $'git switch -c tmp && git commit -m a\ngit commit -m b'
check_in main allow "cd $repos/feature && git add -A && git commit -m x"
check_in main allow "cd '$repos/feature'; git commit -m 'about main'"
check_in main allow $'cd '"$repos"$'/feature\ngit add -A\ngit commit -m x'
HOME=$repos check_in main allow 'cd ~/feature && git commit -m x'
HOME=$repos check_in main block 'cd ~/main && git commit -m x'
HOME=$repos check_in main block 'cd "~/feature"; git commit -m x'
check_in main block "cd $repos/feature && sleep 0 & git commit -m x"
check_in main block "cd $repos/feature && git rebase feature main && git commit -m x"
check_in main block "cd $repos/feature && gh pr merge --delete-branch && git commit -m x"
check_in main block "cd $repos/feature/.. && git commit -m x"
check_in main allow "cd $repos/feature && npm test >/dev/null 2>&1 && git commit -m x"
HOOK=$hook

echo
echo "unrelated commands still fine:"
check allow 'npm run test'
check allow 'git status --short'

echo
[ "$fail" -eq 0 ] && echo "ALL PASS" || echo "FAILURES ABOVE"
exit "$fail"
