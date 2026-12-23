set -e
# libaom 3.14.1 at -Os, as sharp-libvips builds it (MinSizeRel). -Os and -O3 give identical files.
mkdir -p /w/b/aom/build && cd /w/b/aom/build
cmake -G Ninja /w/src-lib/aom -DCMAKE_INSTALL_PREFIX=/w/b/aom -DCMAKE_INSTALL_LIBDIR=lib -DCMAKE_BUILD_TYPE=MinSizeRel \
 -DBUILD_SHARED_LIBS=FALSE -DENABLE_DOCS=0 -DENABLE_TESTS=0 -DENABLE_TESTDATA=0 -DENABLE_TOOLS=0 -DENABLE_EXAMPLES=0 \
 -DCONFIG_PIC=1 -DENABLE_NASM=1 -DCONFIG_AV1_HIGHBITDEPTH=1 -DCONFIG_WEBM_IO=0 -DCONFIG_AV1_DECODER=0 >cmake.log
ninja install >ninja.log
# libsharpyuv, from libwebp
mkdir -p /w/b/webp/build && cd /w/b/webp/build
cmake -G Ninja /w/src-lib/libwebp -DCMAKE_INSTALL_PREFIX=/w/b/webp -DCMAKE_INSTALL_LIBDIR=lib -DCMAKE_BUILD_TYPE=MinSizeRel -DBUILD_SHARED_LIBS=OFF \
 -DWEBP_BUILD_ANIM_UTILS=OFF -DWEBP_BUILD_CWEBP=OFF -DWEBP_BUILD_DWEBP=OFF -DWEBP_BUILD_GIF2WEBP=OFF -DWEBP_BUILD_IMG2WEBP=OFF \
 -DWEBP_BUILD_VWEBP=OFF -DWEBP_BUILD_WEBPINFO=OFF -DWEBP_BUILD_WEBPMUX=OFF -DWEBP_BUILD_EXTRAS=OFF >cmake.log
ninja install >ninja.log
# libheif 1.23.1 (sharp 0.35.3's) with the aom encoder and libsharpyuv
mkdir -p /w/b/heif/build && cd /w/b/heif/build
PKG_CONFIG_PATH=/w/b/aom/lib/pkgconfig:/w/b/webp/lib/pkgconfig CMAKE_PREFIX_PATH=/w/b/webp cmake -G Ninja /w/src-lib/libheif \
 -DCMAKE_BUILD_TYPE=MinSizeRel -DCMAKE_INSTALL_PREFIX=/w/b/heif -DCMAKE_INSTALL_LIBDIR=lib -DBUILD_SHARED_LIBS=FALSE \
 -DBUILD_DOCUMENTATION=0 -DBUILD_TESTING=0 -DENABLE_PLUGIN_LOADING=0 -DWITH_EXAMPLES=0 -DWITH_LIBDE265=0 -DWITH_X265=0 \
 -DWITH_AOM_DECODER=OFF -DWITH_DAV1D=OFF -DWITH_GDK_PIXBUF=OFF -DWITH_OpenH264_DECODER=OFF -DWITH_LIBSHARPYUV=ON >cmake.log 2>&1
grep -i -E "sharpyuv|aom" cmake.log | head
ninja install >ninja.log
g++ -O2 -DLIBHEIF_STATIC_BUILD -I/w/b/heif/include /w/h/henc.cc -o /w/h/henc \
 /w/b/heif/lib/libheif.a /w/b/aom/lib/libaom.a /w/b/webp/lib/libsharpyuv.a -lz -lpthread -lm -ldl
ls -l /w/h/henc
