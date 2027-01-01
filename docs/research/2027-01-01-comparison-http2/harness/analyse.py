"""Prints the quality tables from raw/scores.tsv. Run from the repository's root."""

import collections
import csv
import math
import sys
from statistics import median

PATH = sys.argv[1] if len(sys.argv) > 1 else "docs/research/2027-01-01-comparison-http2/raw/scores.tsv"
cases = collections.defaultdict(dict)
for row in csv.DictReader(open(PATH), delimiter="\t"):
    cases[row["image"], int(row["width"])][row["file"]] = (
        int(row["bytes"]),
        float(row["ssimulacra2"]),
        -float(row["butteraugli"]),
    )


def frontier(files, metric):
    """micro-image's sweep without the files that are larger and no better."""
    kept = []
    for point in sorted((v[0], v[metric]) for k, v in files.items() if k.startswith("micro-q")):
        if not kept or point[1] > kept[-1][1]:
            kept.append(point)
    return kept


def bytes_at(files, metric, score):
    points = frontier(files, metric)
    for low, high in zip(points, points[1:]):
        if low[1] <= score <= high[1]:
            share = (score - low[1]) / (high[1] - low[1])
            return math.exp(math.log(low[0]) + share * math.log(high[0] / low[0]))
    return None


def score_at(files, metric, size):
    points = frontier(files, metric)
    for low, high in zip(points, points[1:]):
        if low[0] <= size <= high[0]:
            return low[1] + math.log(size / low[0]) / math.log(high[0] / low[0]) * (high[1] - low[1])
    return None


def spread(values, digits=2):
    return f"{median(values):.{digits}f} ({min(values):.{digits}f} to {max(values):.{digits}f}), n={len(values)}"


for theirs in ("next.avif", "next.webp"):
    print(f"\n== micro-image's AVIF against {theirs}")
    default = [(f["micro.avif"][0] / f[theirs][0], f["micro.avif"][1] - f[theirs][1]) for f in cases.values()]
    print("default files: bytes", spread([d[0] for d in default]))
    print("default files: score", spread([d[1] for d in default]), "higher in", sum(d[1] > 0 for d in default))
    for metric, name in ((1, "ssimulacra2"), (2, "butteraugli")):
        need = {k: bytes_at(f, metric, f[theirs][metric]) for k, f in cases.items()}
        ratios = {k: v / cases[k][theirs][0] for k, v in need.items() if v}
        print(f"bytes at the same {name}:", spread(list(ratios.values())), "outside the sweep:", [k for k in need if not need[k]])
        print("  worst", sorted(ratios.items(), key=lambda x: -x[1])[:4])
    gains = {k: score_at(f, 1, f[theirs][0]) for k, f in cases.items()}
    gains = {k: v - cases[k][theirs][1] for k, v in gains.items() if v}
    print("score at the same bytes:", spread(list(gains.values()), 1))
    for image in ("neom-landscape", "flat-graphic-text", "ui-text-light"):
        for width in (1920, 1200, 828, 640, 256):
            f = cases[image, width]
            size, score, butter = f[theirs]
            need, reach, other = bytes_at(f, 1, score), score_at(f, 1, size), bytes_at(f, 2, butter)
            print(
                f"{image} {width}: {size / 1024:.1f} KB at {score:.1f}; needs {(need or 0) / 1024:.1f} KB ({(need or 0) / size:.2f}x);"
                f" scores {reach or 0:.1f} at that size; butteraugli {(other or 0) / size:.2f}x;"
                f" default {f['micro.avif'][0] / 1024:.1f} KB at {f['micro.avif'][1]:.1f}"
            )
