#!/bin/bash
# PreToolUse(Bash): block a call that only waits. A fixed sleep holds the session until it ends,
# finds the job unfinished or done long ago, and then costs a turn to ask again.
#
# Two shapes are blocked, both only in the foreground: a command that opens with a sleep of 30 s
# or more, and gh's own --watch. A sleep inside a script, a loop or a heredoc is left alone.
input=$(cat)

# most commands name neither, and stop here without starting a process
[[ $input == *sleep* || $input == *watch* ]] || exit 0

IFS=$'\t' read -r background waits < <(printf '%s' "$input" | jq -r '
  .tool_input
  | (.command // "") as $command
  | [ (.run_in_background // false),
      (if ($command | test("^\\s*(cd\\s[^;&|\\n]*(;|&&|\\n)\\s*)?sleep\\s+(([3-9][0-9]|[0-9]{3,})(\\.[0-9]+)?s?|[0-9.]+[mh])\\s*(;|&&|#|\\n|$)"))
         then "sleep"
       elif ($command | split("<<")[0] // "" | gsub("\"[^\"]*\"|\u0027[^\u0027]*\u0027"; "_")
             | test("(^|[;&|\\n]\\s*)gh\\s+(run\\s+watch|pr\\s+checks\\s[^;&|\\n]*--watch)"))
         then "ci"
       else "" end) ]
  | @tsv')

[ "$background" = true ] && exit 0

case "$waits" in
  sleep)
    cat >&2 <<'E'
Blocked: a fixed sleep in the foreground. Wait for the job itself, in the background, and carry on or end the turn. You are woken when it ends.
- A command you started: run it with run_in_background: true. It reports by itself, so don't poll it.
- A job on another machine or in a container: run_in_background: true on
    until ssh HOST 'grep -q DONE job.log'; do sleep 5; done; ssh HOST 'tail job.log'
  Have the job write its last line on failure too, or the loop never ends.
- CI on a pull request: watch_pull_request in T3 Code, otherwise gh pr checks <n> --watch with run_in_background: true.
E
    exit 2
    ;;
  ci)
    echo "Blocked: watching CI in the foreground. Use watch_pull_request in T3 Code and end the turn, or run this same command with run_in_background: true. Either one wakes you when the checks finish." >&2
    exit 2
    ;;
esac
exit 0
