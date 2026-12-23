#!/bin/bash
# pgo.sh <src> <out> <march> [extra cflags]  gcc profile-guided build of libaom. Trains on the held-out images, never on the scored ones.
set -e
src=$1 out=$2 m=$3; shift 3; F="-O3 -fPIC -fno-asynchronous-unwind-tables -ffunction-sections -fdata-sections -march=$m $*"
P=/w/b/$out-prof; mkdir -p $P
bash /w/build-aom.sh $out-gen $src Release "$F -fprofile-generate -fprofile-update=atomic -fprofile-dir=$P" | tail -1
g++ -O2 -DLIBHEIF_STATIC_BUILD -I/w/b/heif/include /w/h/henc.cc -o /w/h/henc-$out-gen -fprofile-generate -fprofile-dir=$P /w/b/heif/lib/libheif.a /w/b/$out-gen/lib/libaom.a /w/b/svt/lib/libSvtAv1Enc.a -lz -lpthread -lm -ldl
while read n w h; do /w/h/henc-$out-gen /w/hold/$n.rgb $w $h /tmp/pgo.avif aom 50 0 speed=6 >/dev/null; done < /w/hold/list.tsv
# gcc names profiles after the object path, so the second build has to live in the same directory
mkdir -p /w/b/$out; mv /w/b/$out-gen/build /w/b/$out-gen/build-gen; mkdir /w/b/$out-gen/build
bash /w/build-aom.sh $out-gen $src Release "$F -fprofile-use=$P -fprofile-partial-training -fprofile-correction -Wno-missing-profile" | tail -1
mkdir -p /w/b/$out/lib; cp /w/b/$out-gen/lib/libaom.a /w/b/$out/lib/; find $P -name '*.gcda' | wc -l
