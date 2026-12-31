#!/usr/bin/env bash
# Builds a drop-in replacement for the libvips-cpp.so inside @img/sharp-libvips-linux-x64.
#
#   # writes libvips-cpp.so.<version> here
#   docker build --platform=linux/amd64 -f apps/cache-rust/Dockerfile --target=libvips-amd64 --output=. .
#   LIBVIPS_PATH=/abs/path/libvips-cpp.so.8.18.8 npm --workspace=micro-image-cache start
#
# It runs sharp-libvips' own build script with these changes:
#   1. -O3 for every library. Upstream compiles most of them, libaom included, with -Os.
#   2. libaom from a pinned commit of its main branch, whose all-intra search is about
#      twice as fast as 3.14.1 at the same quality and size.
#   3. mozjpeg from a fork of the same version: faster JPEG encoding and decoding.
#   4. patches from forks for libpng (filters on write), zlib-ng (inflate), lcms2 (colour
#      profiles), libimagequant (GIF colours), libwebp (decoding) and libvips (16-bit resize,
#      alpha, GIF decoding).
#      3 and 4 change no output: every file is the same, byte for byte.
# Numbers: docs/research/2026-12-23-encoder-cpu/ and the pull requests in the forks.
#
# SHARP_LIBVIPS_REF must be the @img/sharp-libvips version that the installed sharp
# depends on: the replacement has to match the headers sharp was compiled against.
# When sharp is upgraded, change it here and rebuild. That includes every security release:
# the proxy's container runs this library, not the one sharp installs.
set -euo pipefail

SHARP_LIBVIPS_REF=${SHARP_LIBVIPS_REF:-v1.3.5}
AOM_COMMIT=${AOM_COMMIT:-16c899ba7a18dee1089fee88053ba98c236e1727}
# A commit on top of the version that sharp-libvips uses.
MOZJPEG_COMMIT=${MOZJPEG_COMMIT:-610377e658e3ba6f758edae7e39f2d44b2fb44d2}
# <directory in posix.sh> <fork> <release the commit was made on>...<commit>: the difference is
# applied to the release that sharp-libvips uses, and the build stops when it does not fit.
PATCHES=${PATCHES:-"
png libpng 3061454d980de7d53608f594194cfac722721d2a...1e4100c78cf84563c45220fd95cabee0b29f668a
zlib-ng zlib-ng 12731092979c6d07f42da27da673a9f6c7b13586...4dba13323875df562b6c9c35512f868b44e7d677
lcms Little-CMS 21c582a594fe5279f90c0b93437c398f93bf62b0...804dfe96e0f75b9b5853844d75bb60115456f6b5
imagequant libimagequant 9c6eca0f62c9fe63650c1f15e527bc94b280f4d2...25e2d27b7768757800608808e6ff360cb41a0f80
webp libwebp 4fa21912338357f89e4fd51cf2368325b59e9bd9...d6a6b569d143ef1c0b1bd3c754392b664ed7b1ad
vips libvips 3664cfc5dc2c5661288f5bf5a85ccc51c64c1626...33bb62bd6fab077f353b2f742c9af321464a2330
"}
WORK=${WORK:-/work}
OUT=${OUT:-/out}

mkdir -p "$WORK" "$OUT"
git clone --quiet --depth 1 --branch "$SHARP_LIBVIPS_REF" https://github.com/lovell/sharp-libvips "$WORK/sharp-libvips"

git init --quiet "$WORK/aom"
git -C "$WORK/aom" fetch --quiet --depth 1 https://aomedia.googlesource.com/aom "$AOM_COMMIT"
git -C "$WORK/aom" checkout --quiet FETCH_HEAD

patch_edits=()
while read -r dep fork range; do
  [ -n "$dep" ] || continue
  curl --fail --silent --show-error --location --retry 3 "https://github.com/fueled-by-donuts/$fork/compare/$range.diff" > "$WORK/$dep.diff"
  patch_edits+=(-e "s#^cd \${DEPS}/$dep\$#&\npatch -p1 < $WORK/$dep.diff#")
done <<< "$PATCHES"
# Little CMS 2.20 put a wrapper around the function this patch's context names.
sed -i 's/(_cmsPipelineEval16Fn) DataCLUT->Params->Interpolation.Lerp16/CLUTEval16/' "$WORK/lcms.diff"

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
  -e "s#mozilla/mozjpeg/archive/\${VERSION_MOZJPEG}#fueled-by-donuts/mozjpeg/archive/$MOZJPEG_COMMIT#" \
  -e 's/--disable-unversioned-libpng-config/& --enable-intel-sse/' \
  "${patch_edits[@]}" \
  "$WORK/sharp-libvips/build/posix.sh" > "$script"

# A sed that stops matching after an upstream edit would silently build the slow library.
grep -q 'FLAGS+=" -O3 -fPIC"' "$script"
grep -q "cp -r $WORK/aom/" "$script"
grep -q "fueled-by-donuts/mozjpeg/archive/$MOZJPEG_COMMIT" "$script"
grep -q -- '--enable-intel-sse' "$script"
for diff in "$WORK"/*.diff; do grep -q "^patch -p1 < $diff" "$script"; done
if grep -q 'MinSizeRel' "$script"; then exit 1; fi

export PLATFORM=linux-x64
export PKG_CONFIG="sharp-pkgconf --static"
# Upstream's baseline. libaom, libvips and mozjpeg select AVX2 code at run time.
export FLAGS="-march=nehalem"
export RUSTFLAGS="-Zlocation-detail=none -Zfmt-debug=none"
export MESON="--cross-file=$WORK/meson.ini"
bash "$script"

cp "$WORK"/target/lib/libvips-cpp.so.* "$OUT/"
