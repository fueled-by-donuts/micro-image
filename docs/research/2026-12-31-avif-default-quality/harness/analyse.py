"""Prints the README's quality tables. Run from the repo root."""

import collections
import csv
from statistics import median

HERE = "docs/research/2026-12-31-avif-default-quality/raw/scores.tsv"
BEFORE = "docs/research/2026-12-24-comparison-rust-proxy/raw/scores.tsv"


def read(path):
    cases = collections.defaultdict(dict)
    for row in csv.DictReader(open(path), delimiter="\t"):
        cases[row["image"], int(row["width"])][row["file"]] = (
            int(row["bytes"]),
            float(row["ssimulacra2"]),
        )
    return cases


here, before = read(HERE), read(BEFORE)
cases = list(here)
# an image is 4:2:0 when the shipped file is the 4:2:0 one, not the 4:4:4 one
half = [k for k in cases if here[k]["new"][0] != here[k]["444-q55"][0]]
full = [k for k in cases if k not in half]


def compare(title, keys, a, b):
    size = [a(k)[0] / b(k)[0] for k in keys]
    score = [a(k)[1] - b(k)[1] for k in keys]
    print(
        f"{title:34} n={len(keys)} bytes {median(size):.3f}x ({min(size):.2f}-{max(size):.2f})"
        f"  score {median(score):+.2f} ({min(score):+.1f} to {max(score):+.1f})"
        f"  lower in {sum(s < 0 for s in score)}"
    )


pick = lambda table, name: lambda k: table[k][name]
new, old = pick(here, "new"), pick(here, "old")
for quality in (53, 54, 55, 56, 57):
    compare(f"4:4:4 q{quality} against 4:2:0 q56", half, pick(here, f"444-q{quality}"), new)
compare("new default against old", cases, new, old)
compare("  4:2:0 photos", half, new, old)
compare("  other sources", full, new, old)
for name in ("nextreal-avif55", "nextreal-webp75"):
    compare(f"old against {name}", cases, old, pick(before, name))
    compare(f"new against {name}", cases, new, pick(before, name))
same = sum(here[k]["old"][0] == before[k]["shipped"][0] for k in cases)
drift = max(abs(here[k]["old"][1] - before[k]["shipped"][1]) for k in cases)
print(f"old container: {same} of {len(cases)} files the same size as 2026-12-24, scores within {drift:.2f}")
