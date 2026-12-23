set -e
# mk.sh: static libheif 1.23.1 with the aom and svt plugins
mkdir -p /w/b/heif/build; cd /w/b/heif/build
PKG_CONFIG_PATH=/w/b/aom-os/lib/pkgconfig:/w/b/svt/lib/pkgconfig cmake -G Ninja /w/src-lib/libheif -DCMAKE_BUILD_TYPE=Release -DCMAKE_INSTALL_PREFIX=/w/b/heif -DCMAKE_INSTALL_LIBDIR=lib -DBUILD_SHARED_LIBS=FALSE -DBUILD_DOCUMENTATION=0 -DBUILD_TESTING=0 -DENABLE_PLUGIN_LOADING=0 -DWITH_EXAMPLES=0 -DWITH_LIBDE265=0 -DWITH_X265=0 -DWITH_SvtEnc=ON -DWITH_GDK_PIXBUF=OFF -DWITH_LIBSHARPYUV=OFF >cmake.log 2>&1
grep -i "svt\|aom" cmake.log; ninja install >ninja.log
