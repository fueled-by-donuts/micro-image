#!/bin/bash
# build-aom.sh <name> <srcdir> <cmake build type> <cflags> [extra cmake args]
set -e
n=$1 s=$2 t=$3 f=$4; shift 4
mkdir -p /w/b/$n/build; cd /w/b/$n/build
CFLAGS="$f" CXXFLAGS="$f" AOM_AS_FLAGS="" cmake -G Ninja $s -DCMAKE_INSTALL_PREFIX=/w/b/$n -DCMAKE_INSTALL_LIBDIR=lib -DCMAKE_BUILD_TYPE=$t \
 -DBUILD_SHARED_LIBS=FALSE -DENABLE_DOCS=0 -DENABLE_TESTS=0 -DENABLE_TESTDATA=0 -DENABLE_TOOLS=0 -DENABLE_EXAMPLES=0 \
 -DCONFIG_PIC=1 -DENABLE_NASM=1 -DENABLE_RVV=0 -DCONFIG_AV1_HIGHBITDEPTH=1 -DCONFIG_WEBM_IO=0 "$@" >cmake.log
ninja install >ninja.log
ls -l /w/b/$n/lib/libaom.a
