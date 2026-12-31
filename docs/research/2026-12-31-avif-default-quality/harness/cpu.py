"""Prints the CPU ratios. "main" is the container at quality 50, "pr" the one at 56. Run from the repo root."""

import re
from statistics import median

HERE = "docs/research/2026-12-31-avif-default-quality/raw/cpu.tsv"
BEFORE = "docs/research/2026-12-27-comparison-faster-libraries/raw/results.tsv"


def read(path):
    rows = {}
    for line in open(path):
        cell = line.rstrip("\n").split("\t")
        if len(cell) >= 5 and cell[2].endswith(" ms"):
            size = int(re.match(r"\d+", cell[4])[0])
            rows.setdefault(cell[0], {})[cell[1]] = (float(cell[2][:-3]), size)
    return rows


here, before = read(HERE), read(BEFORE)
avif = [case for case in here if case.endswith("800w avif")]
print(len(here), "cases,", len(avif), "of them to AVIF at 800w")
for name, cases in (("AVIF", avif), ("the rest", [c for c in here if "avif" not in c])):
    ratios = [here[c]["pr"][0] / here[c]["main"][0] for c in cases]
    print(f"{name}: CPU against quality 50 {median(ratios):.3f}x ({min(ratios):.2f}-{max(ratios):.2f})")
for case in ("avif", "webp", "jpeg"):
    ours, theirs = here[case]["pr"], here[case]["imgproxy"]
    print(f"19 widths, {case}: {ours[0] / here[case]['main'][0]:.3f}x quality 50, {ours[0] / theirs[0]:.2f}x imgproxy", ours, theirs)
for rival in ("next", "ipx", "imgproxy"):
    more = [c for c in here if rival in here[c] and here[c]["pr"][0] >= here[c][rival][0]]
    sizes = [here[c][rival][1] / here[c]["pr"][1] for c in avif]
    print(f"{rival}: less CPU than micro-image in {more}; AVIF size {min(sizes):.2f}-{max(sizes):.2f}x")
slow = [here[c][s][0] / before[c][s][0] for c in here for s in here[c] if c in before and s in before[c] and not (s in ("main", "pr"))]
print(f"the other servers took {median(slow):.2f}x the CPU of 2026-12-27")
