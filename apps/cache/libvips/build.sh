#!/usr/bin/env bash
# Builds a drop-in replacement for the libvips-cpp.so inside @img/sharp-libvips-linux-x64.
#
#   # writes libvips-cpp.so.<version> here
#   docker build --platform=linux/amd64 -f apps/cache-rust/Dockerfile --target=libvips-amd64 --output=. .
#   LIBVIPS_PATH=/abs/path/libvips-cpp.so.8.18.3 npm --workspace=micro-image-cache start
#
# It runs sharp-libvips' own build script with two changes:
#   1. -O3 for every library. Upstream compiles most of them, libaom included, with -Os.
#   2. libaom from a pinned commit of its main branch, whose all-intra search is about
#      twice as fast as 3.14.1 at the same quality and size.
# Numbers: docs/research/2026-12-23-encoder-cpu/.
#
# SHARP_LIBVIPS_REF must be the @img/sharp-libvips version that the installed sharp
# depends on: the replacement has to match the headers sharp was compiled against.
# When sharp is upgraded, change it here and rebuild.
set -euo pipefail

SHARP_LIBVIPS_REF=${SHARP_LIBVIPS_REF:-v1.3.2}
AOM_COMMIT=${AOM_COMMIT:-16c899ba7a18dee1089fee88053ba98c236e1727}
WORK=${WORK:-/work}
OUT=${OUT:-/out}

mkdir -p "$WORK" "$OUT"
git clone --quiet --depth 1 --branch "$SHARP_LIBVIPS_REF" https://github.com/lovell/sharp-libvips "$WORK/sharp-libvips"

git init --quiet "$WORK/aom"
git -C "$WORK/aom" fetch --quiet --depth 1 https://aomedia.googlesource.com/aom "$AOM_COMMIT"
git -C "$WORK/aom" checkout --quiet FETCH_HEAD

platform="$WORK/sharp-libvips/platforms/linux-x64"
# Upstream installs its pkgconf wrapper under the name Debian uses for the real binary,
# so it gets another name here.
sed 's#exec pkgconf#exec /usr/bin/pkgconf#' "$platform/x86_64-linux-gnu-pkgconf" > /usr/local/bin/sharp-pkgconf
chmod +x /usr/local/bin/sharp-pkgconf
cp "$platform/Toolchain.cmake" "$platform/meson.ini" "$WORK/"

script="$WORK/posix.sh"
sed \
  -e "s#DEPS=/deps#DEPS=$WORK/deps#" \
  -e "s#TARGET=/target#TARGET=$WORK/target#" \
  -e "s#PACKAGE=/packaging#PACKAGE=$WORK#" \
  -e "s#ROOT=/root#ROOT=$WORK#" \
  -e "s#/packaging/versions.properties#$WORK/sharp-libvips/versions.properties#g" \
  -e 's/FLAGS+=" -Os -fPIC"/FLAGS+=" -O3 -fPIC"/' \
  -e 's/MinSizeRel/Release/g' \
  -e "s#^\$CURL https://storage.googleapis.com/aom-releases.*#cp -r $WORK/aom/. \${DEPS}/aom/#" \
  "$WORK/sharp-libvips/build/posix.sh" > "$script"

# A sed that stops matching after an upstream edit would silently build the slow library.
grep -q 'FLAGS+=" -O3 -fPIC"' "$script"
grep -q "cp -r $WORK/aom/" "$script"
if grep -q 'MinSizeRel' "$script"; then exit 1; fi

export PLATFORM=linux-x64
export PKG_CONFIG="sharp-pkgconf --static"
# Upstream's baseline. libaom, libvips and mozjpeg select AVX2 code at run time.
export FLAGS="-march=nehalem"
export RUSTFLAGS="-Zlocation-detail=none -Zfmt-debug=none"
export MESON="--cross-file=$WORK/meson.ini"
bash "$script"

cp "$WORK"/target/lib/libvips-cpp.so.* "$OUT/"
