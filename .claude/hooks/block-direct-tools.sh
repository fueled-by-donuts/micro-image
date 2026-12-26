#!/bin/bash
# PreToolUse(Bash): force tooling through npm scripts so the agent, hooks, and CI all run the
# identical command.
#
# Only the leading program of each command segment is inspected. Text the shell does not run as a
# command is removed first: heredoc bodies (a script being written to a file, or sent to another
# machine), quoted strings and comments.
#
# One perl for the whole command. Starting a process per line made a 300-line heredoc wait 9 s on
# a busy machine before it ran.
jq -r '.tool_input.command // ""' | perl -0777 -ne '
  s/\\\n/ /g; # a backslash at the end of a line continues it
  s{
      (?<!<)<<-?[ \t]*(["\x27]?)(\w+)\1([^\n]*\n)(?:.*?\n)??[ \t]*\2(?=\n|\z)
    | \\.
    | \x27[^\x27]*\x27
    | "(?:[^"\\]|\\.)*"
    | (?:^|(?<=\s))\#[^\n]*
  }{defined $3 ? " $3" : " _ "}gsex;

  for (split /&&|\|\||[;|\n]/) {
    my ($first, $second) = split;
    next unless defined $first;
    $first = $second // "" if $first eq "npx";
    exit 3 if $first =~ /^(?:turbo|oxlint|oxfmt|vitest|tsdown|tsc)$/;
  }
'

if [ "${PIPESTATUS[1]}" -eq 3 ]; then
  echo "Blocked: do not invoke turbo/oxlint/oxfmt/vitest/tsdown/tsc directly. Use the project's npm scripts (npm run lint, npm run format, npm run typecheck, npm run test, npm run build) so you run what CI runs." >&2
  exit 2
fi
exit 0
